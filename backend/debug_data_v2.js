const pool = require('./config/db');

async function checkData() {
    try {
        console.log('--- DIAGNOSTIC DONNÉES ---');

        // 1. Voir les marchés
        const marches = await pool.query('SELECT id_marche, reference, codfam FROM marche ORDER BY id_marche DESC LIMIT 3');
        console.log('Marchés récents:', JSON.stringify(marches.rows, null, 2));

        if (marches.rows.length > 0) {
            const marche = marches.rows[0];
            const codfam = marche.codfam;

            console.log(`\nAnalyse pour le marché ID ${marche.id_marche} (Famille: "${codfam}")`);

            if (!codfam) {
                console.log("❌ ERREUR: Ce marché n'a pas de code famille (codfam est null ou vide).");
                console.log("Les articles ne peuvent pas être filtrés sans famille.");
            } else {
                // 2. Voir les articles de cette famille (recherche exacte)
                const articlesExact = await pool.query('SELECT count(*) FROM article WHERE codfam = $1', [codfam]);
                console.log(`Articles avec codfam EXACT "${codfam}": ${articlesExact.rows[0].count}`);

                // 3. Voir si c'est un problème d'espaces (TRIM)
                const articlesTrim = await pool.query('SELECT count(*) FROM article WHERE TRIM(codfam) = TRIM($1)', [codfam]);
                console.log(`Articles avec codfam TRIM (sans espaces): ${articlesTrim.rows[0].count}`);

                // 4. Lister quelques familles d'articles pour comparer
                const sampleFamilles = await pool.query('SELECT DISTINCT codfam FROM article LIMIT 10');
                console.log('Exemples de familles dans la table article:', JSON.stringify(sampleFamilles.rows.map(r => r.codfam), null, 2));
            }
        }

    } catch (err) {
        console.error("Erreur:", err);
    } finally {
        pool.end();
    }
}

checkData();
