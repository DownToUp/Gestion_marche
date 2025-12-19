const pool = require('../config/db');

(async () => {
    try {
        await pool.query("SELECT setval('marche_unified_id_seq', (SELECT MAX(id) FROM marche_unified));");
        console.log('✅ Sequence marche_unified_id_seq updated.');
        process.exit(0);
    } catch (e) {
        console.error('❌ Error updating sequence:', e);
        process.exit(1);
    }
})();
