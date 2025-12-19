const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const logger = require('../services/logger.service');

(async () => {
    try {
        const sqlPath = path.resolve(__dirname, '../migrations/drop_old_marche_tables.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        logger.info('Suppression des anciennes tables...');
        await pool.query(sql);

        logger.info('✅ Anciennes tables supprimées avec succès');
        console.log('✅ Anciennes tables supprimées avec succès');
        process.exit(0);
    } catch (err) {
        logger.error('❌ Erreur lors de la suppression', { error: err.message });
        console.error('❌ Erreur lors de la suppression:', err.message);
        process.exit(1);
    }
})();
