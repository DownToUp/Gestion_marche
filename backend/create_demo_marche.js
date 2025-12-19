const pool = require('./config/db');
const logger = require('./services/logger.service');

async function createDemoMarche() {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        console.log('🚀 Création d\'un marché de démonstration...');

        // 1. Créer un marché de test
        console.log('📄 Création du marché...');
        const marcheResult = await client.query(
            `INSERT INTO marche_unified (reference, objet, date_marche, montant, fournisseur, code_famille, etat_de_marche, type_achat)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
            ['DEMO-2025-001', 'Marché de démonstration - Achats par lots et bénéficiaires', new Date().toISOString().split('T')[0], 0, 'Fournisseur Demo', 'Matériel', 'en_cours', 'MARCHE']
        );
        const marcheId = marcheResult.rows[0].id;
        console.log(`✅ Marché créé avec ID: ${marcheId}`);

        // 2. Créer quelques articles simples directement dans article_marche_bcm
        console.log('📦 Création des articles...');
        const articles = [];

        // Créer 9 articles simples (3 par lot)
        const articleData = [
            { codart: 'ART001', designation: 'Ordinateur Portable', prix: 1200 },
            { codart: 'ART002', designation: 'Imprimante Laser', prix: 800 },
            { codart: 'ART003', designation: 'Clavier USB', prix: 50 },
            { codart: 'ART004', designation: 'Table Bureau', prix: 300 },
            { codart: 'ART005', designation: 'Chaise Bureau', prix: 200 },
            { codart: 'ART006', designation: 'Armoire Métallique', prix: 400 },
            { codart: 'ART007', designation: 'Stylo Bic', prix: 2 },
            { codart: 'ART008', designation: 'Ramette Papier A4', prix: 5 },
            { codart: 'ART009', designation: 'Agrafeuse', prix: 15 }
        ];

        for (const artData of articleData) {
            // Créer l'article directement dans article_marche_bcm
            // D'abord s'assurer que l'article existe dans la table article
            await client.query(
                `INSERT INTO article (codart, designation, codfam, pu)
                 VALUES ($1, $2, $3, $4)
                 ON CONFLICT (codart) DO NOTHING`,
                [artData.codart, artData.designation, 1, artData.prix]
            );

            // Générer manuellement l'id_m_bc
            const maxIdResult = await client.query('SELECT COALESCE(MAX(id_m_bc), 0) + 1 as next_id FROM article_marche_bcm');
            const nextId = maxIdResult.rows[0].next_id;

            // Insérer avec l'ID explicite
            await client.query(
                `INSERT INTO article_marche_bcm (id_m_bc, id_marche, codart, prix, unite)
                 VALUES ($1, $2, $3, $4, $5)`,
                [nextId, marcheId, artData.codart, artData.prix, 'U']
            );

            articles.push({
                id_m_bc: nextId,
                codart: artData.codart,
                designation: artData.designation,
                prix_unitaire: artData.prix,
                famille: 'Matériel'
            });
        }
        console.log(`✅ ${articles.length} articles créés`);

        // 3. Créer 3 lots
        console.log('📦 Création des lots...');
        const lots = [];
        const lotNames = ['Lot Bizerte', 'Lot Tunis', 'Lot Sousse'];

        for (let i = 0; i < 3; i++) {
            const lotResult = await client.query(
                `INSERT INTO lot (id_marche, nom_lot, ref_lot, prefixe)
                 VALUES ($1, $2, $3, $4) RETURNING id_lot`,
                [marcheId, lotNames[i], `LOT${i+1}-DEMO`, `L${i+1}`]
            );

            lots.push({
                id_lot: lotResult.rows[0].id_lot,
                nom_lot: lotNames[i],
                ref_lot: `LOT${i+1}-DEMO`,
                articles: []
            });
        }
        console.log(`✅ ${lots.length} lots créés`);

        // 4. Assigner 3 articles à chaque lot avec des quantités différentes
        console.log('🔄 Assignation des articles aux lots...');
        const beneficiaires = ['dggm', 'eiat', 'dgt', 'ieiam'];

        for (let lotIndex = 0; lotIndex < lots.length; lotIndex++) {
            const lot = lots[lotIndex];
            let totalLot = 0;

            // Prendre 3 articles pour ce lot (différents pour chaque lot)
            const lotArticles = articles.slice(lotIndex * 3, (lotIndex + 1) * 3);

            for (const article of lotArticles) {
                // Quantité différente pour chaque lot (entre 5 et 50)
                const qteGlobale = Math.floor(Math.random() * 45) + 5;

                // Ajouter l'article au lot
                const lotArticleResult = await client.query(
                    `INSERT INTO lot_article (id_lot, id_m_bc, qte_globale, prix_unitaire)
                     VALUES ($1, $2, $3, $4) RETURNING id_lot_article`,
                    [lot.id_lot, article.id_m_bc, qteGlobale, article.prix_unitaire]
                );

                const id_lot_article = lotArticleResult.rows[0].id_lot_article;
                const montantArticle = qteGlobale * article.prix_unitaire;
                totalLot += montantArticle;

                console.log(`  📄 ${article.codart} ajouté au ${lot.nom_lot} - Qté: ${qteGlobale}, Prix: ${article.prix_unitaire} TND, Montant: ${montantArticle} TND`);

                // Répartir entre 4 bénéficiaires
                const qteParBeneficiaire = Math.floor(qteGlobale / 4);
                const reste = qteGlobale % 4;

                for (let b = 0; b < beneficiaires.length; b++) {
                    const qteBenef = b < reste ? qteParBeneficiaire + 1 : qteParBeneficiaire;

                    if (qteBenef > 0) {
                        await client.query(
                            `INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
                             VALUES ($1, $2, $3)`,
                            [id_lot_article, beneficiaires[b], qteBenef]
                        );
                    }
                }

                lot.articles.push({
                    ...article,
                    qte_globale: qteGlobale,
                    montant_article: montantArticle,
                    repartition: beneficiaires.map((benef, index) => {
                        const qteBenef = index < reste ? qteParBeneficiaire + 1 : qteParBeneficiaire;
                        return {
                            beneficiaire: benef,
                            qte: qteBenef,
                            montant: qteBenef * article.prix_unitaire
                        };
                    })
                });
            }

            lot.total_lot = totalLot;
            console.log(`✅ ${lot.nom_lot} - Total: ${totalLot.toFixed(2)} TND`);
        }

        // 5. Calculer le total du marché
        const totalMarche = lots.reduce((sum, lot) => sum + lot.total_lot, 0);

        // Mettre à jour le montant du marché
        await client.query(
            'UPDATE marche_unified SET montant = $1 WHERE id = $2',
            [totalMarche, marcheId]
        );

        await client.query('COMMIT');

        // 6. Afficher le résumé
        console.log('\n🎉 MARCHÉ DE DÉMONSTRATION CRÉÉ AVEC SUCCÈS !');
        console.log('=' .repeat(60));
        console.log(`📄 Marché: ${marcheResult.rows[0].reference}`);
        console.log(`💰 Montant Total: ${totalMarche.toFixed(2)} TND`);
        console.log(`📦 Nombre de Lots: ${lots.length}`);
        console.log(`📋 Nombre d'Articles: ${articles.length}`);
        console.log(`👥 Nombre de Bénéficiaires: ${beneficiaires.length}`);

        console.log('\n📊 DÉTAIL PAR LOT:');
        lots.forEach((lot, index) => {
            console.log(`\n🏷️  ${lot.nom_lot} (${lot.ref_lot})`);
            console.log(`   💰 Total Lot: ${lot.total_lot.toFixed(2)} TND`);
            console.log(`   📦 Articles: ${lot.articles.length}`);
            console.log('   📋 Articles:');
            lot.articles.forEach((article, artIndex) => {
                console.log(`      ${artIndex + 1}. ${article.codart} - Qté: ${article.qte_globale}, Prix: ${article.prix_unitaire} TND, Montant: ${article.montant_article} TND`);
                console.log(`         👥 Répartition: ${article.repartition.map(r => `${r.beneficiaire}: ${r.qte}`).join(', ')}`);
            });
        });

        console.log('\n✅ Toutes les données ont été créées avec succès !');
        console.log('🔗 Vous pouvez maintenant accéder au marché via l\'interface web.');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Erreur lors de la création du marché de démonstration:', error);
        logger.error('Erreur création marché démo', { error: error.message, stack: error.stack });
    } finally {
        client.release();
    }
}

// Exécuter le script
if (require.main === module) {
    createDemoMarche()
        .then(() => {
            console.log('\n🏁 Script terminé.');
            process.exit(0);
        })
        .catch((error) => {
            console.error('Erreur fatale:', error);
            process.exit(1);
        });
}

module.exports = { createDemoMarche };