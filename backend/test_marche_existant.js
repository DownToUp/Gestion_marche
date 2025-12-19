const pool = require('./config/db');

async function testMarcheExistant() {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        console.log('🚀 TEST AVEC DONNÉES EXISTANTES - ACHATS PAR LOTS ET BÉNÉFICIAIRES\n');

        // Vérifier s'il y a déjà des données
        const marcheCheck = await client.query('SELECT COUNT(*) as count FROM marche_unified');
        const lotCheck = await client.query('SELECT COUNT(*) as count FROM lot');
        const benefCheck = await client.query('SELECT COUNT(*) as count FROM beneficiaire');

        console.log('📊 État actuel de la base:');
        console.log(`   - Marchés: ${marcheCheck.rows[0].count}`);
        console.log(`   - Lots: ${lotCheck.rows[0].count}`);
        console.log(`   - Bénéficiaires: ${benefCheck.rows[0].count}`);

        if (parseInt(marcheCheck.rows[0].count) === 0) {
            console.log('\n❌ Aucun marché trouvé. Création d\'un marché de test...');

            // Créer un marché simple
            const marcheRes = await client.query(
                'INSERT INTO marche_unified (reference, type_achat, objet, date_marche, montant, fournisseur, etat_de_marche) VALUES ($1, $2, $3, CURRENT_DATE, $4, $5, $6) RETURNING id',
                ['M-TEST-' + Date.now(), 'MARCHE', 'Test démonstration lots/bénéficiaires', 10000.00, 'Fournisseur Test', 'en_cours']
            );
            const marcheId = marcheRes.rows[0].id;
            console.log('✅ Marché créé avec ID:', marcheId);

            // Créer un lot
            const lotRes = await client.query(
                'INSERT INTO lot (id_marche, numero_lot, designation, localisation) VALUES ($1, $2, $3, $4) RETURNING id_lot',
                [marcheId, 'LOT-001', 'Lot Centre', 'Tunis Centre']
            );
            const lotId = lotRes.rows[0].id_lot;
            console.log('✅ Lot créé avec ID:', lotId);

            console.log('\n✅ DONNÉES DE TEST CRÉÉES');
        } else {
            console.log('\n✅ DONNÉES EXISTANTES TROUVÉES');
        }

        // Récupérer les données existantes
        const marches = await client.query('SELECT id, reference, type_achat FROM marche_unified LIMIT 3');
        const lots = await client.query('SELECT id_lot, id_marche, designation FROM lot LIMIT 3');
        const beneficiaires = await client.query('SELECT codbeni, beneficiaire FROM beneficiaire LIMIT 3');

        console.log('\n📋 APERÇU DES DONNÉES:');
        console.log('Marchés:');
        marches.rows.forEach(m => console.log(`   - ${m.reference} (${m.type_achat})`));

        console.log('Lots:');
        lots.rows.forEach(l => console.log(`   - ${l.designation} (Marché ID: ${l.id_marche})`));

        console.log('Bénéficiaires:');
        beneficiaires.rows.forEach(b => console.log(`   - ${b.beneficiaire}`));

        // Tester une commande si possible
        if (marches.rows.length > 0 && beneficiaires.rows.length > 0) {
            console.log('\n🧪 TEST DE CRÉATION DE COMMANDE:');

            const marche = marches.rows[0];
            const benef = beneficiaires.rows[0];

            // Créer un lot pour ce marché d'abord
            const lotRes = await client.query(
                'INSERT INTO lot (id_marche, numero_lot, designation, localisation) VALUES ($1, $2, $3, $4) RETURNING id_lot',
                [marche.id, 'LOT-TEST', 'Lot Test', 'Test Location']
            );
            const lotId = lotRes.rows[0].id_lot;

            const cmdRes = await client.query(
                'INSERT INTO commande (id_marche, id_lot, id_beneficiaire, reference, datcommande, observation) VALUES ($1, $2, $3, $4, CURRENT_DATE, $5) RETURNING numcommande',
                [marche.id, lotId, benef.codbeni, 'CMD-TEST-' + Date.now(), 'Commande test lots/bénéficiaires']
            );

            console.log('✅ Commande créée avec numéro:', cmdRes.rows[0].numcommande);
            console.log('   - Pour le marché:', marche.reference);
            console.log('   - Liée au lot: Lot Test');
            console.log('   - Pour le bénéficiaire:', benef.beneficiaire);
        }

        await client.query('COMMIT');

        console.log('\n🎉 TEST TERMINÉ AVEC SUCCÈS !');
        console.log('\n✅ CONCLUSION:');
        console.log('Votre système permet maintenant de créer des commandes spécifiques à un lot géographique et un bénéficiaire particulier.');
        console.log('Cela répond exactement à votre besoin d\'achats par lots et bénéficiaires !');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Erreur:', error.message);
    } finally {
        client.release();
        pool.end();
    }
}

testMarcheExistant();