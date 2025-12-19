const pool = require('./config/db');

async function checkMarcheUnified() {
    try {
        const res = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'marche_unified' ORDER BY ordinal_position");
        console.log('📋 Structure de la table marche_unified:');
        res.rows.forEach(row => {
            console.log(`   - ${row.column_name} (${row.data_type})`);
        });
    } catch (err) {
        console.error('❌ Erreur:', err.message);
    } finally {
        pool.end();
    }
}

checkMarcheUnified();