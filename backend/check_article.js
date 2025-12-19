const pool = require('./config/db');

async function checkArticleSchema() {
    try {
        const res = await pool.query(`
      SELECT column_name, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'article'
    `);
        console.log(JSON.stringify(res.rows, null, 2));
    } catch (err) {
        console.error('Erreur:', err);
    } finally {
        pool.end();
    }
}

checkArticleSchema();
