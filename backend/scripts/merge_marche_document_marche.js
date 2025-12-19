const fs = require('fs');
const path = require('path');
const pool = require('../config/db');
const logger = require('../services/logger.service');

(async () => {
    try {
        const sqlPath = path.resolve(__dirname, '../migrations/merge_marche_document_marche.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');
        await pool.query('BEGIN');
        await pool.query(sql);
        await pool.query('COMMIT');
        logger.info('Migration merge_marche_document_marche executed successfully');
        process.exit(0);
    } catch (err) {
        await pool.query('ROLLBACK');
        logger.error('Migration failed', { error: err.message, stack: err.stack });
        console.error('Migration failed:', err);
        process.exit(1);
    }
})();
