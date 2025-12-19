const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const logger = require('../services/logger.service');

(async () => {
    try {
        const sqlPath = path.resolve(__dirname, '../migrations/insert_test_marche.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        logger.info('Exécution du script d\'insertion de test...');
        await pool.query(sql);

        logger.info('✅ Ligne de test insérée avec succès dans marche_unified');
        console.log('✅ Ligne de test insérée avec succès dans marche_unified');
        process.exit(0);
    } catch (err) {
        logger.error('❌ Erreur lors de l\'insertion', { error: err.message });
        console.error('❌ Erreur lors de l\'insertion:', err.message);
        process.exit(1);
    }
})();
