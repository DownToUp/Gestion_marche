const pool = require('./config/db');

async function checkTables() {
    const tables = ['article_marche_bcm', 'lot', 'lot_article', 'lot_article_benef'];

    try {
        for (const table of tables) {
            const res = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        );
      `, [table]);

            console.log(`Table '${table}' exists: ${res.rows[0].exists}`);
        }
    } catch (err) {
        console.error('Error checking tables:', err);
    } finally {
        pool.end();
    }
}

checkTables();
