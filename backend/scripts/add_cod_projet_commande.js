const pool = require('../config/db');

async function runMigration() {
    const client = await pool.connect();
    try {
        console.log('Starting migration for commande table...');
        await client.query('BEGIN');

        // Check if column exists
        const res = await client.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'commande' AND column_name = 'cod_projet'
        `);

        if (res.rows.length === 0) {
            console.log('Adding cod_projet column...');
            await client.query(`ALTER TABLE commande ADD COLUMN cod_projet INTEGER REFERENCES projet(num)`);
        } else {
            console.log('cod_projet column already exists.');
        }

        // Check if old column exists and rename/drop if needed? 
        // User said "num_projet est une fausse colonne", imply discard or migrate.
        // Let's keep it safe: we add cod_projet. If num_projet exists, we leave it be for now unless asked to drop.

        await client.query('COMMIT');
        console.log('Migration successful');
    } catch (e) {
        await client.query('ROLLBACK');
        console.error('Migration failed:', e.message);
    } finally {
        client.release();
        process.exit();
    }
}

runMigration();
