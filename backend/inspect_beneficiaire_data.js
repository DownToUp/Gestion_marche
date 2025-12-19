const pool = require('./config/db');

async function inspectData() {
    try {
        const res = await pool.query('SELECT * FROM beneficiaire LIMIT 5');
        console.log('Data in beneficiaire:', res.rows);
    } catch (err) {
        console.error(err);
    } finally {
        pool.end();
    }
}

inspectData();
