const pool = require('./config/db');

async function inspectTable() {
    try {
        const res = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'beneficiaire'
    `);
        console.log('Columns for beneficiaire:', res.rows);
    } catch (err) {
        console.error(err);
    } finally {
        pool.end();
    }
}

inspectTable();
