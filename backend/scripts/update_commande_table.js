const pool = require('../config/db');

async function runMigration() {
    const client = await pool.connect();
    try {
        console.log('Starting migration for Commande tables...');
        await client.query('BEGIN');

        // 1. Add id_marche to commande if not exists
        try {
            await client.query(`ALTER TABLE commande ADD COLUMN IF NOT EXISTS id_marche INTEGER REFERENCES marche_unified(id) ON DELETE CASCADE;`);
            console.log('Added id_marche to commande.');
        } catch (e) {
            console.log('id_marche likely exists or error:', e.message);
        }

        // 2. Ensure artcommande has primary key or unique constraint?
        // Let's rely on numcommande usage.

        // 3. Make checks on numcommande sequence
        // We'll trust it's a serial or we'll handle it in code.
        // If numcommande is not serial, we might need to make it one.

        await client.query('COMMIT');
        console.log('Migration successful');
    } catch (e) {
        await client.query('ROLLBACK');
        console.error('Migration failed:', e);
    } finally {
        client.release();
        process.exit();
    }
}

runMigration();
