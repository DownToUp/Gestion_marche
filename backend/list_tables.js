const { Pool } = require('pg');

const pool = new Pool({
    user: 'raouf',
    host: 'localhost',
    database: 'Gestion_marches',
    password: '12345678',
    port: 5432,
});

async function listAllTables() {
    try {
        const result = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema='public' 
      ORDER BY table_name
    `);

        console.log('📋 Toutes les tables dans la base de données:\n');
        result.rows.forEach((row, index) => {
            console.log(`${index + 1}. ${row.table_name}`);
        });

        console.log(`\n✅ Total: ${result.rows.length} tables`);

    } catch (error) {
        console.error('Erreur:', error.message);
    } finally {
        await pool.end();
    }
}

listAllTables();
