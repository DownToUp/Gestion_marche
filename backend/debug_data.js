const pool = require('./config/db');

async function checkData() {
    try {
        console.log('--- 1. LISTE DES MARCHÉS ---');
        const marches = await pool.query('SELECT id_marche, reference, codfam FROM marche LIMIT 5');
        console.table(marches.rows);

        if (marches.rows.length > 0) {
            const marche = marches.rows[0];
            console.log(`\n--- 2. ARTICLES POUR LA FAMILLE DU MARCHÉ ${marche.reference} (ID: ${marche.id_marche}, FAMILLE: ${marche.codfam}) ---`);

            const articles = await pool.query('SELECT codart, designation, codfam FROM article WHERE codfam = $1 LIMIT 5', [marche.codfam]);
            console.table(articles.rows);

            if (articles.rows.length === 0) {
                console.log("⚠️ AUCUN ARTICLE TROUVÉ POUR CETTE FAMILLE !");
                console.log("Vérifions quelques articles au hasard pour voir leurs familles :");
                const randomArticles = await pool.query('SELECT codart, designation, codfam FROM article LIMIT 5');
                console.table(randomArticles.rows);
            } else {
                console.log("✅ Des articles existent pour cette famille.");

                console.log(`\n--- 3. TEST DE LA REQUÊTE DU CONTROLEUR POUR LE MARCHÉ ${marche.id_marche} ---`);
                const query = `
          SELECT a.codart, a.designation
          FROM article a
          JOIN marche m ON a.codfam = m.codfam
          WHERE m.id_marche = $1
          AND a.codart NOT IN (
            SELECT DISTINCT lal.codart 
            FROM ligne_article_lot lal
            JOIN lot l ON l.id_lot = lal.id_lot
            WHERE l.id_marche = $1
          )
        `;
                const result = await pool.query(query, [marche.id_marche]);
                console.log(`${result.rows.length} articles trouvés par la requête.`);
                console.table(result.rows);
            }
        } else {
            console.log("Aucun marché trouvé.");
        }

    } catch (err) {
        console.error("Erreur:", err);
    } finally {
        pool.end();
    }
}

checkData();
