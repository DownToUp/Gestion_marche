const pool = require('./config/db');
const fs = require('fs');
const path = require('path');

async function runMigration() {
    const client = await pool.connect();

    try {
        console.log('Starting migration: Change marche_unified.id to VARCHAR using reference...');

        await client.query('BEGIN');

        // Read and execute the migration SQL
        const migrationPath = path.join(__dirname, 'migrations', 'change_marche_unified_id_to_reference.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

        await client.query(migrationSQL);

        await client.query('COMMIT');

        console.log('Migration completed successfully!');

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Migration failed:', error);
        throw error;
    } finally {
        client.release();
    }
}

runMigration()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));