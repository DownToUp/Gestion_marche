const pool = require('./config/db');

async function checkMarcheColumns() {
    try {
        const columns = await pool.query(`
            SELECT column_name, data_type
            FROM information_schema.columns
            WHERE table_name = 'marche'
            ORDER BY ordinal_position
        `);

        console.log('📋 Colonnes dans la table marche:');
        console.table(columns.rows);

    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        process.exit();
    }
}

checkMarcheColumns();
