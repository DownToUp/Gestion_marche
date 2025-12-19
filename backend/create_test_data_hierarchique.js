const pool = require('./config/db');

async function createTestDataHierarchique() {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        console.log('🚀 CRÉATION DE DONNÉES DE TEST HIÉRARCHIQUES\n');

        // 1. Créer un marché de test
        console.log('🏗️ Création d\'un marché de test...');
        const marcheRes = await client.query(
            'INSERT INTO marche_unified (reference, type_achat, objet, date_marche, montant, fournisseur, etat_de_marche) VALUES ($1, $2, $3, CURRENT_DATE, $4, $5, $6) RETURNING id',
            ['M-HIERARCHIQUE-' + Date.now(), 'MARCHE', 'Marché test pour démonstration hiérarchique lots/articles/bénéficiaires', 100000.00, 'Fournisseur Test Hierarchique', 'en_cours']
        );
        const marcheId = marcheRes.rows[0].id;
        console.log('✅ Marché créé avec ID:', marcheId);

        // 2. Créer des articles dans le marché
        console.log('📦 Ajout d\'articles au marché...');
        const articles = [
            { codart: 'ART001', prix: 25.50, unite: 'kg', quantite: 2000 },
            { codart: 'ART002', prix: 45.00, unite: 'pièce', quantite: 500 },
            { codart: 'ART003', prix: 12.75, unite: 'mètre', quantite: 3000 }
        ];

        for (const art of articles) {
            await client.query(
                'INSERT INTO article_marche_bcm (id_m_bc, codart, id_marche, reference, prix, unite, quant_demand) VALUES (nextval(\'article_marche_bcm_id_m_bc_seq\'), $1, $2, $3, $4, $5, $6)',
                [art.codart, marcheId, 'REF-' + art.codart, art.prix, art.unite, art.quantite]
            );
            console.log(`   ✅ Article ${art.codart} ajouté`);
        }

        // 3. Créer des lots
        console.log('📍 Création de lots...');
        const lots = [
            { numero: 'LOT-TUNIS', designation: 'Lot Tunis', localisation: 'Tunis et environs' },
            { numero: 'LOT-SOUSSE', designation: 'Lot Sousse', localisation: 'Sousse et environs' }
        ];

        const lotsIds = [];
        for (const lot of lots) {
            const lotRes = await client.query(
                'INSERT INTO lot (id_marche, numero_lot, designation, localisation, montant_lot) VALUES ($1, $2, $3, $4, $5) RETURNING id_lot',
                [marcheId, lot.numero, lot.designation, lot.localisation, 50000.00]
            );
            lotsIds.push(lotRes.rows[0].id_lot);
            console.log(`   ✅ Lot ${lot.designation} créé`);
        }

        // 4. Répartir les articles dans les lots
        console.log('📊 Répartition des articles dans les lots...');
        for (const lotId of lotsIds) {
            for (const art of articles) {
                // Chaque lot reçoit la moitié de chaque article
                const qteParLot = Math.floor(art.quantite / 2);

                const articleMarche = await client.query(
                    'SELECT id_m_bc FROM article_marche_bcm WHERE id_marche = $1 AND codart = $2',
                    [marcheId, art.codart]
                );
                const idMbc = articleMarche.rows[0].id_m_bc;

                await client.query(
                    'INSERT INTO lot_article (id_lot, id_m_bc, qte_globale) VALUES ($1, $2, $3)',
                    [lotId, idMbc, qteParLot]
                );
                console.log(`   ✅ ${qteParLot} ${art.unite} de ${art.codart} dans le lot ${lotId}`);
            }
        }

        // 5. Créer des bénéficiaires s'ils n'existent pas
        console.log('👥 Vérification/création des bénéficiaires...');
        const beneficiairesData = [
            'École Polytechnique de Tunis',
            'Institut Préparatoire aux Études d\'Ingénieurs de Tunis',
            'École Supérieure des Sciences et Techniques de Tunis'
        ];

        for (const benef of beneficiairesData) {
            await client.query('INSERT INTO beneficiaire (beneficiaire) VALUES ($1) ON CONFLICT DO NOTHING', [benef]);
        }
        console.log('✅ Bénéficiaires vérifiés/créés');

        // 6. Allocation aux bénéficiaires
        console.log('🎯 Allocation des articles aux bénéficiaires...');
        const beneficiaires = await client.query('SELECT codbeni, beneficiaire FROM beneficiaire WHERE beneficiaire = ANY($1)', [beneficiairesData]);

        for (const lotId of lotsIds) {
            const lotArticles = await client.query(`
                SELECT la.id_lot_article, amb.codart, la.qte_globale
                FROM lot_article la
                JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
                WHERE la.id_lot = $1
            `, [lotId]);

            for (const lotArt of lotArticles.rows) {
                // Diviser la quantité globale entre les bénéficiaires
                const qteParBenef = Math.floor(lotArt.qte_globale / beneficiaires.rows.length);

                for (const benef of beneficiaires.rows) {
                    await client.query(
                        'INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee) VALUES ($1, $2, $3)',
                        [lotArt.id_lot_article, benef.codbeni, qteParBenef]
                    );
                    console.log(`   ✅ ${qteParBenef} unités de ${lotArt.codart} allouées à ${benef.beneficiaire.substring(0, 30)}...`);
                }
            }
        }

        // 7. Créer quelques commandes de test
        console.log('📋 Création de commandes de test...');
        const lotTunis = lotsIds[0];
        const benef1 = beneficiaires.rows[0];

        const cmdRes = await client.query(
            'INSERT INTO commande (id_marche, id_lot, id_beneficiaire, reference, datcommande, observation) VALUES ($1, $2, $3, $4, CURRENT_DATE, $5) RETURNING numcommande',
            [marcheId, lotTunis, benef1.codbeni, 'CMD-HIERARCHIQUE-' + Date.now(), 'Commande test pour démonstration hiérarchique']
        );
        console.log('✅ Commande créée pour test');

        await client.query('COMMIT');

        console.log('\n🎉 DONNÉES DE TEST HIÉRARCHIQUES CRÉÉES AVEC SUCCÈS !');
        console.log('📊 Marché créé avec ID:', marcheId);
        console.log('🔍 Vous pouvez maintenant tester la vue hiérarchique avec ce marché.');

        return marcheId;

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Erreur lors de la création des données:', error.message);
        throw error;
    } finally {
        client.release();
    }
}

// Exécuter si appelé directement
if (require.main === module) {
    createTestDataHierarchique()
        .then(marcheId => {
            console.log('\n✅ Marché de test créé avec ID:', marcheId);
            pool.end();
        })
        .catch(err => {
            console.error('Erreur:', err);
            pool.end();
        });
}

module.exports = { createTestDataHierarchique };