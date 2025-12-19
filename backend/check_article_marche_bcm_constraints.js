const pool = require('./config/db');

async function checkConstraints() {
    try {
        const res = await pool.query("SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'article_marche_bcm' ORDER BY ordinal_position");
        console.log('📋 Structure complète de la table article_marche_bcm:');
        res.rows.forEach(row => {
            console.log(`   - ${row.column_name} (${row.data_type}) ${row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`);
        });
    } catch (err) {
        console.error('❌ Erreur:', err.message);
    } finally {
        pool.end();
    }
}

checkConstraints();