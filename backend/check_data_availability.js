const pool = require('./config/db');

async function checkData() {
    try {
        console.log('--- Markets ---');
        const { rows: markets } = await pool.query('SELECT id_marche, reference, codfam FROM marche');
        console.table(markets);

        console.log('\n--- Articles Sample ---');
        const { rows: articles } = await pool.query('SELECT codart, designation, codfam FROM article LIMIT 10');
        console.table(articles);

        console.log('\n--- Checking Availability for each Market ---');
        for (const m of markets) {
            console.log(`Checking Market ${m.id_marche} (Fam: ${m.codfam})...`);
            if (!m.codfam) {
                console.log('  -> No family defined. Should show all articles.');
                continue;
            }

            const { rows: count } = await pool.query('SELECT COUNT(*) FROM article WHERE codfam = $1', [m.codfam]);
            console.log(`  -> Articles in family ${m.codfam}: ${count[0].count}`);

            const { rows: available } = await pool.query(`
        SELECT COUNT(*) 
        FROM article a
        WHERE a.codfam = $1
        AND a.codart NOT IN (
          SELECT DISTINCT lal.codart 
          FROM ligne_article_lot lal
          JOIN lot l ON l.id_lot = lal.id_lot
          WHERE l.id_marche = $2
        )
      `, [m.codfam, m.id_marche]);
            console.log(`  -> Available articles: ${available[0].count}`);
        }

        process.exit(0);
    } catch (err) {
        console.error('Error checking data:', err);
        process.exit(1);
    }
}

checkData();
