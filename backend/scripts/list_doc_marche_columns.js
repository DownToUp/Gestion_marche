const pool = require('../config/db');

(async () => {
    try {
        const { rows } = await pool.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'document_marche' AND table_schema = 'public'
      ORDER BY ordinal_position;
    `);
        console.log('--- Colonnes de document_marche ---');
        rows.forEach(r => console.log(`${r.column_name} : ${r.data_type}`));
        process.exit(0);
    } catch (e) {
        console.error('Erreur :', e);
        process.exit(1);
    }
})();
