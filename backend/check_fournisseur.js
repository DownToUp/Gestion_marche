const pool = require('./config/db');

async function checkFournisseurColumns() {
    try {
        const columns = await pool.query(`
            SELECT column_name, data_type
            FROM information_schema.columns
            WHERE table_name = 'fournisseur'
            ORDER BY ordinal_position
        `);

        console.log('📋 Colonnes dans la table fournisseur:');
        console.table(columns.rows);

        // Sample data
        const sample = await pool.query('SELECT * FROM fournisseur LIMIT 3');
        console.log('\n📦 Données exemple:');
        console.table(sample.rows);

    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        process.exit();
    }
}

checkFournisseurColumns();
