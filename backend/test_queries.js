const pool = require('./config/db');

async function testDashboardQueries() {
    try {
        console.log('🧪 Test 1: Total marchés...');
        const totalMarches = await pool.query('SELECT COUNT(*) as total FROM marche');
        console.log('✅ Total marchés:', totalMarches.rows[0].total);

        console.log('\n🧪 Test 2: Montant total...');
        const montantTotal = await pool.query('SELECT COALESCE(SUM(montant), 0) as total FROM marche');
        console.log('✅ Montant total:', montantTotal.rows[0].total);

        console.log('\n🧪 Test 3: Total commandes...');
        const totalCommandes = await pool.query('SELECT COUNT(*) as total FROM commande');
        console.log('✅ Total commandes:', totalCommandes.rows[0].total);

        console.log('\n🧪 Test 4: Répartition par état...');
        const repartitionEtat = await pool.query(`
            SELECT 
                'Non démarré' as etat,
                COUNT(*) as nombre
            FROM marche
        `);
        console.log('✅ Répartition:', repartitionEtat.rows);

        console.log('\n🧪 Test 5: Statistiques marchés (REQUÊTE COMPLEXE)...');
        const marchesStats = await pool.query(`
            SELECT 
                m.id_marche,
                m.reference,
                m.objet,
                m.montant,
                f.fournisseur as fournisseur_nom,
                COUNT(DISTINCT ad.codart) as nb_articles,
                COALESCE(SUM(ad.quantite_totale), 0) as qte_totale,
                0 as qte_commandee,
                0 as pourcentage_avancement,
                'Non démarré' as etat
            FROM marche m
            LEFT JOIN fournisseur f ON m.codfour = f.codfour
            LEFT JOIN art_document ad ON m.id_marche = ad.doc_id
            GROUP BY m.id_marche, m.reference, m.objet, m.montant, f.fournisseur
            ORDER BY m.id_marche DESC
        `);
        console.log('✅ Marchés stats:', marchesStats.rows.length, 'marchés trouvés');
        console.table(marchesStats.rows);

        console.log('\n✅ TOUS LES TESTS RÉUSSIS !');

    } catch (err) {
        console.error('\n❌ ERREUR:', err.message);
        console.error('Détails:', err);
    } finally {
        process.exit();
    }
}

testDashboardQueries();
