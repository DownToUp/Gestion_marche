const pool = require('./config/db');

async function testMarcheComplet() {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        console.log('🚀 TEST D\'UN MARCHÉ COMPLET - ACHATS PAR LOTS ET BÉNÉFICIAIRES\n');

        // ========================================================================
        // ÉTAPE 1: CRÉER LES DONNÉES DE RÉFÉRENCE SI ELLES N'EXISTENT PAS
        // ========================================================================
        console.log('📝 ÉTAPE 1: Vérification/création des données de référence...');

        // Vérifier/créer des bénéficiaires
        let benefRes = await client.query('SELECT codbeni, beneficiaire FROM beneficiaire LIMIT 5');
        if (benefRes.rows.length < 4) {
            console.log('   Création de bénéficiaires...');
            await client.query(`
                INSERT INTO beneficiaire (beneficiaire) VALUES
                ('Direction Générale des Mines'),
                ('École Nationale d\\'Ingénieurs de Tunis'),
                ('Direction Générale des Travaux Publics'),
                ('Institut National des Sciences Appliquées et de Technologie')
                ON CONFLICT DO NOTHING
            `);
        }

        // Vérifier/créer des articles
        let articleRes = await client.query('SELECT codart, designation FROM article LIMIT 3');
        if (articleRes.rows.length < 2) {
            console.log('   Création d\\'articles...');
            await client.query(`
                INSERT INTO article (codart, designation, codfam, unite, pu) VALUES
                ('BR001', 'Brique standard 20x10x5 cm', 1, 'pièce', 0.50),
                ('CI001', 'Ciment Portland 50kg', 1, 'sac', 15.00),
                ('FE001', 'Fer à béton Ø8mm', 2, 'mètre', 8.00)
                ON CONFLICT (codart) DO NOTHING
            `);
        }

        // Vérifier/créer un fournisseur
        let fourRes = await client.query('SELECT codfour FROM fournisseur LIMIT 1');
        if (fourRes.rows.length === 0) {
            console.log('   Création d\\'un fournisseur...');
            await client.query(`
                INSERT INTO fournisseur (abrfour, designation, adresse, tel, email) VALUES
                ('FOUR001', 'Société Tunisienne de Matériaux de Construction', 'Tunis, Tunisie', '71 123 456', 'contact@stmc.tn')
            `);
        }

        // ========================================================================
        // ÉTAPE 2: CRÉER UN MARCHÉ EXEMPLE
        // ========================================================================
        console.log('\n🏗️ ÉTAPE 2: Création d\\'un marché exemple...');

        const marcheRef = 'M-TEST-' + Date.now();
        const marcheRes = await client.query(`
            INSERT INTO marche_unified (reference, type_achat, objet, date_marche, montant, fournisseur, etat)
            VALUES ($1, 'MARCHE', 'Fourniture de matériaux de construction pour les établissements éducatifs', CURRENT_DATE, 150000.00, 'Société Tunisienne de Matériaux de Construction', 'en_cours')
            RETURNING id, reference
        `, [marcheRef]);

        const marcheId = marcheRes.rows[0].id;
        console.log(`   ✅ Marché créé: ${marcheRes.rows[0].reference} (ID: ${marcheId})`);

        // ========================================================================
        // ÉTAPE 3: AJOUTER LES ARTICLES AU MARCHÉ
        // ========================================================================
        console.log('\n📦 ÉTAPE 3: Ajout des articles au marché...');

        await client.query(`
            INSERT INTO article_marche_bcm (id_marche, codart, prix, unite, quantite_totale) VALUES
            ($1, 'BR001', 0.45, 'pièce', 100000),
            ($1, 'CI001', 14.50, 'sac', 5000),
            ($1, 'FE001', 7.80, 'mètre', 20000)
        `, [marcheId]);

        console.log('   ✅ Articles ajoutés au marché');

        // ========================================================================
        // ÉTAPE 4: CRÉER LES LOTS GÉOGRAPHIQUES
        // ========================================================================
        console.log('\n📍 ÉTAPE 4: Création des lots géographiques...');

        const lotsData = [
            { nom: 'Tunis', prefixe: 'TUN', ref: `${marcheRef}-TUN` },
            { nom: 'Sousse', prefixe: 'SOU', ref: `${marcheRef}-SOU` },
            { nom: 'Sfax', prefixe: 'SFX', ref: `${marcheRef}-SFX` }
        ];

        const lotsIds = [];
        for (const lot of lotsData) {
            const lotRes = await client.query(`
                INSERT INTO lot (id_marche, nom_lot, prefixe, ref_lot)
                VALUES ($1, $2, $3, $4)
                RETURNING id_lot, nom_lot
            `, [marcheId, lot.nom, lot.prefixe, lot.ref]);

            lotsIds.push(lotRes.rows[0]);
            console.log(`   ✅ Lot créé: ${lotRes.rows[0].nom_lot} (ID: ${lotRes.rows[0].id_lot})`);
        }

        // ========================================================================
        // ÉTAPE 5: RÉPARTIR LES ARTICLES DANS LES LOTS
        // ========================================================================
        console.log('\n📊 ÉTAPE 5: Répartition des articles dans les lots...');

        // Récupérer les articles du marché
        const articlesMarche = await client.query(`
            SELECT id_m_bc, codart, quantite_totale
            FROM article_marche_bcm
            WHERE id_marche = $1
        `, [marcheId]);

        for (const article of articlesMarche.rows) {
            // Répartir chaque article dans les 3 lots
            const qteParLot = Math.floor(article.quantite_totale / 3);

            for (const lot of lotsIds) {
                await client.query(`
                    INSERT INTO lot_article (id_lot, id_m_bc, qte_globale)
                    VALUES ($1, $2, $3)
                `, [lot.id_lot, article.id_m_bc, qteParLot]);

                console.log(`   ✅ ${article.codart}: ${qteParLot} unités dans ${lot.nom_lot}`);
            }
        }

        // ========================================================================
        // ÉTAPE 6: ALLOCATIONS AUX BÉNÉFICIAIRES
        // ========================================================================
        console.log('\n👥 ÉTAPE 6: Allocation aux bénéficiaires...');

        // Récupérer les bénéficiaires
        const beneficiaires = await client.query('SELECT codbeni, beneficiaire FROM beneficiaire LIMIT 4');

        // Pour chaque lot_article, allouer aux bénéficiaires
        for (const lot of lotsIds) {
            const lotArticles = await client.query(`
                SELECT la.id_lot_article, la.qte_globale, amb.codart
                FROM lot_article la
                JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
                WHERE la.id_lot = $1
            `, [lot.id_lot]);

            for (const lotArt of lotArticles.rows) {
                // Diviser la quantité globale entre les bénéficiaires
                const qteParBenef = Math.floor(lotArt.qte_globale / beneficiaires.rows.length);

                for (const benef of beneficiaires.rows) {
                    await client.query(`
                        INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
                        VALUES ($1, $2, $3)
                    `, [lotArt.id_lot_article, benef.codbeni, qteParBenef]);

                    console.log(`   ✅ ${lotArt.codart} dans ${lot.nom_lot}: ${qteParBenef} pour ${benef.beneficiaire.substring(0, 30)}...`);
                }
            }
        }

        // ========================================================================
        // ÉTAPE 7: CRÉER DES COMMANDES PAR LOT ET BÉNÉFICIAIRE
        // ========================================================================
        console.log('\n📋 ÉTAPE 7: Création de commandes par lot et bénéficiaire...');

        let commandeCount = 0;
        for (const lot of lotsIds) {
            for (const benef of beneficiaires.rows.slice(0, 2)) { // 2 bénéficiaires par lot pour l'exemple
                // Créer une commande pour ce lot/bénéficiaire
                const cmdRes = await client.query(`
                    INSERT INTO commande (id_marche, id_lot, id_beneficiaire, reference, datcommande, observation)
                    VALUES ($1, $2, $3, $4, CURRENT_DATE, $5)
                    RETURNING numcommande
                `, [
                    marcheId,
                    lot.id_lot,
                    benef.codbeni,
                    `CMD-${lot.nom_lot.substring(0, 3)}-${benef.codbeni}-${Date.now()}`,
                    `Commande pour ${lot.nom_lot} - ${benef.beneficiaire}`
                ]);

                const numcommande = cmdRes.rows[0].numcommande;

                // Ajouter quelques articles à cette commande
                const lotArticlesBenef = await client.query(`
                    SELECT lab.id_lot_article_benef, amb.codart, lab.qte_affectee
                    FROM lot_article_benef lab
                    JOIN lot_article la ON la.id_lot_article = lab.id_lot_article
                    JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
                    WHERE la.id_lot = $1 AND lab.id_beneficiaire = $2
                    LIMIT 2
                `, [lot.id_lot, benef.codbeni]);

                for (const art of lotArticlesBenef.rows) {
                    const qteCommandee = Math.floor(art.qte_affectee * 0.8); // Commander 80% de la quantité affectée

                    await client.query(`
                        INSERT INTO artcommande (numcommande, codart, quantite, marche_id, id_lot_article_benef)
                        VALUES ($1, $2, $3, $4, $5)
                    `, [numcommande, art.codart, qteCommandee, marcheId, art.id_lot_article_benef]);

                    console.log(`   ✅ Commande ${numcommande}: ${qteCommandee} ${art.codart} pour ${benef.beneficiaire.substring(0, 20)}... dans ${lot.nom_lot}`);
                }

                commandeCount++;
            }
        }

        // ========================================================================
        // ÉTAPE 8: CRÉER DES RÉCEPTIONS
        // ========================================================================
        console.log('\n📦 ÉTAPE 8: Création de réceptions...');

        // Récupérer quelques commandes pour créer des réceptions
        const commandes = await client.query(`
            SELECT c.numcommande, c.id_lot, c.id_beneficiaire, l.nom_lot, b.beneficiaire
            FROM commande c
            JOIN lot l ON l.id_lot = c.id_lot
            JOIN beneficiaire b ON b.codbeni = c.id_beneficiaire
            WHERE c.id_marche = $1
            LIMIT 3
        `, [marcheId]);

        for (const cmd of commandes.rows) {
            // Créer une réception pour cette commande
            const recRes = await client.query(`
                INSERT INTO reception (id_commande, id_lot, id_beneficiaire, date_reception, reference_bl, observation)
                VALUES ($1, $2, $3, CURRENT_DATE, $4, $5)
                RETURNING id
            `, [
                cmd.numcommande,
                cmd.id_lot,
                cmd.id_beneficiaire,
                `BL-${cmd.numcommande}-${Date.now()}`,
                `Réception pour commande ${cmd.numcommande} - ${cmd.nom_lot}`
            ]);

            const receptionId = recRes.rows[0].id;

            // Ajouter les articles reçus
            const articlesCmd = await client.query(`
                SELECT ac.codart, ac.quantite, ac.id_lot_article_benef
                FROM artcommande ac
                WHERE ac.numcommande = $1
            `, [cmd.numcommande]);

            for (const art of articlesCmd.rows) {
                const qteRecue = art.quantite; // Réception complète pour l'exemple

                await client.query(`
                    INSERT INTO ligne_reception (id_reception, codart, quantite, prix_unitaire, id_lot_article_benef)
                    VALUES ($1, $2, $3, $4, $5)
                `, [receptionId, art.codart, qteRecue, 10.00, art.id_lot_article_benef]); // Prix exemple

                console.log(`   ✅ Réception ${receptionId}: ${qteRecue} ${art.codart} reçus pour ${cmd.nom_lot}`);
            }
        }

        await client.query('COMMIT');

        // ========================================================================
        // RÉSUMÉ FINAL
        // ========================================================================
        console.log('\n🎉 TEST RÉUSSI - MARCHÉ COMPLET CRÉÉ !\n');

        console.log('📊 RÉSUMÉ DU MARCHÉ CRÉÉ :');
        console.log(`   • Référence: ${marcheRef}`);
        console.log(`   • Type: MARCHE`);
        console.log(`   • Montant: 150,000 DT`);
        console.log(`   • ${lotsIds.length} lots géographiques créés`);
        console.log(`   • ${beneficiaires.rows.length} bénéficiaires`);
        console.log(`   • ${commandeCount} commandes créées`);
        console.log(`   • Articles répartis par lot et bénéficiaire`);

        console.log('\n🔍 VÉRIFICATION DES DONNÉES :');

        // Vérifier les allocations
        const allocCheck = await pool.query(`
            SELECT
                l.nom_lot,
                b.beneficiaire,
                a.codart,
                lab.qte_affectee,
                COUNT(c.numcommande) as nb_commandes
            FROM lot_article_benef lab
            JOIN lot_article la ON la.id_lot_article = lab.id_lot_article
            JOIN lot l ON l.id_lot = la.id_lot
            JOIN article_marche_bcm amb ON amb.id_m_bc = la.id_m_bc
            JOIN article a ON a.codart = amb.codart
            JOIN beneficiaire b ON b.codbeni = lab.id_beneficiaire
            LEFT JOIN commande c ON c.id_lot = l.id_lot AND c.id_beneficiaire = b.codbeni AND c.id_marche = l.id_marche
            WHERE l.id_marche = $1
            GROUP BY l.nom_lot, b.beneficiaire, a.codart, lab.qte_affectee
            ORDER BY l.nom_lot, b.beneficiaire, a.codart
            LIMIT 10
        `, [marcheId]);

        console.log('\n📋 ALLOCATIONS PAR LOT ET BÉNÉFICIAIRE :');
        allocCheck.rows.forEach(row => {
            console.log(`   ${row.nom_lot} → ${row.beneficiaire.substring(0, 25)}...: ${row.qte_affectee} ${row.codart} (${row.nb_commandes} commande(s))`);
        });

        console.log('\n✅ PRINCIPE DÉMONTRÉ : Les achats se font maintenant par lots géographiques et bénéficiaires spécifiques !');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Erreur lors du test:', error.message);
        console.error(error);
    } finally {
        client.release();
        pool.end();
    }
}

testMarcheComplet();