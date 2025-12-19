const pool = require('./config/db');

async function checkLotStructure() {
    try {
        const res = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'lot' ORDER BY ordinal_position");
        console.log('📋 Structure de la table lot:');
        res.rows.forEach(row => {
            console.log(`   - ${row.column_name} (${row.data_type})`);
        });
    } catch (err) {
        console.error('❌ Erreur:', err.message);
    } finally {
        pool.end();
    }
}

checkLotStructure();