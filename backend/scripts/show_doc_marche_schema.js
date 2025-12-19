// d:\Gestion-marché app\backend\scripts\show_doc_marche_schema.js
const pool = require('../config/db');
(async () => {
    try {
        const { rows } = await pool.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'document_marche' AND table_schema = 'public';
    `);
        console.log('document_marche columns:', rows);
        process.exit(0);
    } catch (e) {
        console.error('Error:', e);
        process.exit(1);
    }
})();
