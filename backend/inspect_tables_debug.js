const pool = require('./config/db');

async function inspectTables() {
    try {
        console.log('--- ARTICLE TABLE ---');
        const resArticle = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'article'
    `);
        console.log(resArticle.rows);

        console.log('\n--- UNITE TABLE ---');
        const resUnite = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'unite'
    `);
        console.log(resUnite.rows);
    } catch (err) {
        console.error(err);
    } finally {
        pool.end();
    }
}

inspectTables();
