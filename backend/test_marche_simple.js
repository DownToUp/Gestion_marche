const pool = require('./config/db');

async function testMarcheSimple() {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        console.log('🚀 TEST SIMPLE D\'UN MARCHÉ AVEC LOTS ET BÉNÉFICIAIRES\n');

        // 1. Créer un marché simple
        console.log('🏗️ Création d\'un marché...');
        const marcheRef = 'M-TEST-' + Date.now();
        const marcheRes = await client.query(
            'INSERT INTO marche_unified (reference, type_achat, objet, date_marche, montant, fournisseur, etat_de_marche) VALUES ($1, $2, $3, CURRENT_DATE, $4, $5, $6) RETURNING id',
            [marcheRef, 'MARCHE', 'Test matériaux de construction pour démonstration lots/bénéficiaires', 50000.00, 'Fournisseur Test SA', 'en_cours']
        );
        const marcheId = marcheRes.rows[0].id;
        console.log('✅ Marché créé avec ID:', marcheId);

        // 2. Créer un lot
        console.log('📍 Création d\'un lot...');
        const lotRes = await client.query(
            'INSERT INTO lot (id_marche, numero_lot, designation, localisation, montant_lot) VALUES ($1, $2, $3, $4, $5) RETURNING id_lot',
            [marcheId, 'LOT-001', 'Lot Tunis Centre', 'Tunis Centre', 25000.00]
        );
        const lotId = lotRes.rows[0].id_lot;
        console.log('✅ Lot créé avec ID:', lotId);

        // 3. Créer un article_marche_bcm pour l'exemple
        console.log('📦 Création d\'un article dans le marché...');
        const articleMarcheRes = await client.query(
            'INSERT INTO article_marche_bcm (codart, id_marche, prix, unite, quant_demand) VALUES ($1, $2, $3, $4, $5) RETURNING id_m_bc',
            ['BR001', marcheId, 0.50, 'pièce', 1000]
        );
        const idMbc = articleMarcheRes.rows[0].id_m_bc;
        console.log('✅ Article BR001 ajouté avec ID:', idMbc);

        await client.query(
            'INSERT INTO lot_article (id_lot, id_m_bc, qte_globale) VALUES ($1, $2, $3)',
            [lotId, idMbc, 500]
        );
        console.log('✅ 500 briques réparties dans le lot Tunis');

        // 5. Créer des bénéficiaires s'ils n'existent pas
        console.log('👥 Vérification des bénéficiaires...');
        const benefCheck = await client.query('SELECT COUNT(*) as count FROM beneficiaire');
        if (parseInt(benefCheck.rows[0].count) < 2) {
            await client.query('INSERT INTO beneficiaire (beneficiaire) VALUES ($1), ($2)', [
                'École Primaire Tunis Centre',
                'Lycée Technique Tunis'
            ]);
            console.log('✅ Bénéficiaires créés');
        }

        // 6. Allouer aux bénéficiaires
        console.log('🎯 Allocation aux bénéficiaires...');
        const beneficiaires = await client.query('SELECT codbeni, beneficiaire FROM beneficiaire LIMIT 2');
        const lotArticle = await client.query(
            'SELECT id_lot_article FROM lot_article WHERE id_lot = $1',
            [lotId]
        );
        const idLotArticle = lotArticle.rows[0].id_lot_article;

        for (const benef of beneficiaires.rows) {
            await client.query(
                'INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee) VALUES ($1, $2, $3)',
                [idLotArticle, benef.codbeni, 250] // 250 briques par bénéficiaire
            );
            console.log('✅ 250 briques allouées à', benef.beneficiaire.substring(0, 20));
        }

        // 7. Créer une commande pour un lot + bénéficiaire
        console.log('📋 Création d\'une commande...');
        const benef = beneficiaires.rows[0];
        const cmdRes = await client.query(
            'INSERT INTO commande (id_marche, id_lot, id_beneficiaire, reference, datcommande, observation) VALUES ($1, $2, $3, $4, CURRENT_DATE, $5) RETURNING numcommande',
            [marcheId, lotId, benef.codbeni, 'CMD-TEST-' + Date.now(), 'Commande test pour Tunis Centre']
        );
        const numcommande = cmdRes.rows[0].numcommande;
        console.log('✅ Commande créée avec numéro:', numcommande);

        // 8. Ajouter l'article à la commande
        const lotArticleBenef = await client.query(
            'SELECT id_lot_article_benef FROM lot_article_benef WHERE id_lot_article = $1 AND id_beneficiaire = $2',
            [idLotArticle, benef.codbeni]
        );
        const idLotArticleBenef = lotArticleBenef.rows[0].id_lot_article_benef;

        await client.query(
            'INSERT INTO artcommande (numcommande, codart, quantite, marche_id, id_lot_article_benef) VALUES ($1, $2, $3, $4, $5)',
            [numcommande, 'BR001', 200, marcheId, idLotArticleBenef] // Commander 200 briques
        );
        console.log('✅ 200 briques commandées');

        // 9. Créer une réception
        console.log('📦 Création d\'une réception...');
        const recRes = await client.query(
            'INSERT INTO reception (id_commande, id_lot, id_beneficiaire, date_reception, reference_bl, observation) VALUES ($1, $2, $3, CURRENT_DATE, $4, $5) RETURNING id',
            [numcommande, lotId, benef.codbeni, 'BL-TEST-' + Date.now(), 'Réception test']
        );
        const receptionId = recRes.rows[0].id;

        await client.query(
            'INSERT INTO ligne_reception (id_reception, codart, quantite, prix_unitaire, id_lot_article_benef) VALUES ($1, $2, $3, $4, $5)',
            [receptionId, 'BR001', 200, 0.50, idLotArticleBenef]
        );
        console.log('✅ 200 briques reçues');

        await client.query('COMMIT');

        // Vérification finale
        console.log('\n🎉 TEST RÉUSSI !\n');
        console.log('📊 RÉSUMÉ :');
        console.log('- Marché créé avec référence:', marcheRef);
        console.log('- Lot créé: Lot Tunis Centre');
        console.log('- Bénéficiaire:', benef.beneficiaire);
        console.log('- Commande créée et liée au lot + bénéficiaire');
        console.log('- Réception créée et liée au lot + bénéficiaire');

        console.log('\n✅ PRINCIPE VALIDÉ : Les achats se font maintenant par lots géographiques et bénéficiaires spécifiques !');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Erreur:', error.message);
    } finally {
        client.release();
        pool.end();
    }
}

testMarcheSimple();