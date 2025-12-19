const pool = require('./config/db');

async function inspectArticle() {
    try {
        const res = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'article'
    `);
        console.log('Columns for article:', res.rows);
    } catch (err) {
        console.error(err);
    } finally {
        pool.end();
    }
}

inspectArticle();
