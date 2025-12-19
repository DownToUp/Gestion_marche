const pool = require('./config/db');

async function checkSchema() {
    try {
        const res = await pool.query(`
      SELECT column_name, is_nullable, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'marche_details'
    `);
        console.log('Schema for marche_details:', res.rows);
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkSchema();
