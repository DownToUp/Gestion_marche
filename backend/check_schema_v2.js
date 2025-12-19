const pool = require('./config/db');

async function checkTables() {
    try {
        const tablesRes = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
        console.log('Tables:', tablesRes.rows.map(r => r.table_name));

        const detailsRes = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'marche_details'
    `);
        console.log('\nColumns in marche_details:', detailsRes.rows);

        const bcmRes = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'article_marche_bcm'
    `);
        console.log('\nColumns in article_marche_bcm:', bcmRes.rows);

        const lotRes = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'lot'
    `);
        console.log('\nColumns in lot:', lotRes.rows);

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkTables();
