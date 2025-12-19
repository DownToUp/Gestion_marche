const pool = require('./config/db');

async function testDashboardAPI() {
    try {
        console.log('🔍 Testing dashboard query...\n');

        // Test 1: Count marches
        const totalMarches = await pool.query('SELECT COUNT(*) as total FROM marche');
        console.log(`✅ Total marchés: ${totalMarches.rows[0].total}`);

        // Test 2: Count commandes
        const totalCommandes = await pool.query('SELECT COUNT(*) as total FROM commande');
        console.log(`✅ Total commandes: ${totalCommandes.rows[0].total}`);

        // Test 3: Sum montant
        const montantTotal = await pool.query('SELECT COALESCE(SUM(montant), 0) as total FROM marche');
        console.log(`✅ Montant total: ${montantTotal.rows[0].total} €`);

        // Test 4: Main dashboard query
        const marchesStats = await pool.query(`
            SELECT 
                m.id_marche,
                m.reference,
                m.objet,
                m.montant,
                f.fournisseur as fournisseur_nom,
                COUNT(DISTINCT ad.codart) as nb_articles,
                COALESCE(SUM(ad.quantite_totale), 0) as qte_totale,
                COALESCE(SUM(ad.quantite_commandee), 0) as qte_commandee,
                CASE 
                    WHEN COALESCE(SUM(ad.quantite_totale), 0) > 0 
                    THEN ROUND((COALESCE(SUM(ad.quantite_commandee), 0) / SUM(ad.quantite_totale) * 100)::numeric, 2)
                    ELSE 0
                END as pourcentage_avancement,
                CASE
                    WHEN COALESCE(SUM(ad.quantite_commandee), 0) = 0 THEN 'Non démarré'
                    WHEN COALESCE(SUM(ad.quantite_commandee), 0) >= SUM(ad.quantite_totale) THEN 'Terminé'
                    ELSE 'En cours'
                END as etat
            FROM marche m
            LEFT JOIN fournisseur f ON m.codfour = f.codfour
            LEFT JOIN art_document ad ON m.id_marche = ad.doc_id
            GROUP BY m.id_marche, m.reference, m.objet, m.montant, f.fournisseur
            ORDER BY m.id_marche DESC
        `);

        console.log(`\n✅ Marchés trouvés: ${marchesStats.rows.length}`);
        console.log('\n📊 Détails des marchés:');
        console.table(marchesStats.rows);

        // Test 5: Répartition par état
        const repartitionEtat = await pool.query(`
            SELECT 
                etat,
                COUNT(*) as nombre
            FROM (
                SELECT 
                    m.id_marche,
                    CASE
                        WHEN COALESCE(SUM(ad.quantite_commandee), 0) = 0 THEN 'Non démarré'
                        WHEN COALESCE(SUM(ad.quantite_commandee), 0) >= SUM(ad.quantite_totale) THEN 'Terminé'
                        ELSE 'En cours'
                    END as etat
                FROM marche m
                LEFT JOIN art_document ad ON m.id_marche = ad.doc_id
                GROUP BY m.id_marche
            ) as etats
            GROUP BY etat
        `);

        console.log('\n📊 Répartition par état:');
        console.table(repartitionEtat.rows);

        // Test 6: Simulate API response
        const apiResponse = {
            totalMarches: parseInt(totalMarches.rows[0].total),
            totalCommandes: parseInt(totalCommandes.rows[0].total),
            montantTotal: parseFloat(montantTotal.rows[0].total),
            marches: marchesStats.rows,
            repartitionEtat: repartitionEtat.rows
        };

        console.log('\n📦 Réponse API simulée:');
        console.log(JSON.stringify(apiResponse, null, 2));

    } catch (err) {
        console.error('❌ Erreur:', err.message);
        console.error(err);
    } finally {
        process.exit();
    }
}

testDashboardAPI();
