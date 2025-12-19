const pool = require('./config/db');

async function checkTables() {
    try {
        const res = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name");
        console.log('📋 TABLES EXISTANTES DANS LA BASE DE DONNÉES:');
        res.rows.forEach(row => {
            console.log('   - ' + row.table_name);
        });
    } catch (err) {
        console.error('❌ Erreur:', err.message);
    } finally {
        pool.end();
    }
}

checkTables();