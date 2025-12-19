const pool = require('./config/db');

async function checkData() {
    try {
        // Check marches
        const marches = await pool.query('SELECT COUNT(*) as total FROM marche');
        console.log(`📊 Nombre de marchés: ${marches.rows[0].total}`);

        if (marches.rows[0].total > 0) {
            const marchesList = await pool.query('SELECT * FROM marche LIMIT 5');
            console.log('\n📋 Marchés (5 premiers):');
            console.table(marchesList.rows);
        }

        // Check art_document
        const artDoc = await pool.query('SELECT COUNT(*) as total FROM art_document');
        console.log(`\n📦 Nombre d'articles dans art_document: ${artDoc.rows[0].total}`);

        if (artDoc.rows[0].total > 0) {
            const artDocList = await pool.query('SELECT * FROM art_document LIMIT 5');
            console.log('\n📋 Articles (5 premiers):');
            console.table(artDocList.rows);
        }

        // Check commandes
        const commandes = await pool.query('SELECT COUNT(*) as total FROM commande');
        console.log(`\n📝 Nombre de commandes: ${commandes.rows[0].total}`);

        // Test the dashboard query
        console.log('\n🔍 Test de la requête dashboard...');
        const dashboardQuery = await pool.query(`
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
                END as pourcentage_avancement
            FROM marche m
            LEFT JOIN fournisseur f ON m.codfour = f.codfour
            LEFT JOIN art_document ad ON m.id_marche = ad.doc_id
            GROUP BY m.id_marche, m.reference, m.objet, m.montant, f.fournisseur
            LIMIT 3
        `);

        console.log('\n📊 Résultat requête dashboard:');
        console.table(dashboardQuery.rows);

    } catch (err) {
        console.error('❌ Erreur:', err.message);
    } finally {
        process.exit();
    }
}

checkData();
