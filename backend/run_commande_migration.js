const pool = require('./config/db');
const fs = require('fs');

async function runCommandeMigration() {
    try {
        console.log('🚀 Running commande enhancement migration...\n');

        const sql = fs.readFileSync('./backend/migrations/011_add_montant_status_to_commande.sql', 'utf8');

        await pool.query(sql);

        console.log('✅ Migration completed successfully!');

        // Verify the columns were added
        const result = await pool.query(`
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema='public' AND table_name='commande'
            AND column_name IN ('montant_total', 'status')
        `);

        console.log('📋 Columns added:');
        result.rows.forEach(col => console.log(`  ✅ ${col.column_name}`));

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error(error);
    } finally {
        process.exit(0);
    }
}

runCommandeMigration();