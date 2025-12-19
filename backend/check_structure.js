const pool = require('./config/db');

async function checkStructure() {
    try {
        // Check art_document structure
        const columns = await pool.query(`
            SELECT column_name, data_type
            FROM information_schema.columns
            WHERE table_name = 'art_document'
            ORDER BY ordinal_position
        `);

        console.log('📋 Structure de art_document:');
        console.table(columns.rows);

        // Check artcommande structure
        const artcommandeColumns = await pool.query(`
            SELECT column_name, data_type
            FROM information_schema.columns
            WHERE table_name = 'artcommande'
            ORDER BY ordinal_position
        `);

        console.log('\n📋 Structure de artcommande:');
        console.table(artcommandeColumns.rows);

        // Sample data from art_document
        const artDocData = await pool.query('SELECT * FROM art_document LIMIT 3');
        console.log('\n📦 Données art_document:');
        console.table(artDocData.rows);

        // Sample data from artcommande
        const artcommandeData = await pool.query('SELECT * FROM artcommande LIMIT 5');
        console.log('\n📦 Données artcommande:');
        console.table(artcommandeData.rows);

    } catch (err) {
        console.error('❌ Erreur:', err.message);
    } finally {
        process.exit();
    }
}

checkStructure();
