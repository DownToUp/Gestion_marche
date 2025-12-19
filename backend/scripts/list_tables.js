const pool = require('../config/db');
const logger = require('../services/logger.service');
(async () => {
    try {
        const { rows } = await pool.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public'`);
        console.log('Tables in DB:', rows.map(r => r.table_name));
        process.exit(0);
    } catch (err) {
        console.error('Error listing tables', err);
        process.exit(1);
    }
})();
