const pool = require('./config/db');

async function run() {
    try {
        const res = await pool.query('SELECT * FROM artcommande LIMIT 1');
        console.log('✅ Table artcommande exists.');
        console.log('Rows:', res.rows);
    } catch (err) {
        console.error('❌ Error querying artcommande:', err.message);
    } finally {
        process.exit();
    }
}

run();
