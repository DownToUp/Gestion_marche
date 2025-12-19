const pool = require('./config/db');
const fs = require('fs');
const path = require('path');

async function runMigration() {
    const client = await pool.connect();
    try {
        console.log('🚀 Running Migration 009: Add qte_recue and reporting infrastructure');
        console.log('='.repeat(80));

        const sql = fs.readFileSync(path.join(__dirname, 'migrations', '009_add_qte_recue_and_reporting.sql'), 'utf8');

        await client.query('BEGIN');
        await client.query(sql);
        await client.query('COMMIT');

        console.log('✅ Migration 009 applied successfully.');
        console.log('📋 Changes applied:');
        console.log('   - Added qte_recue column to lot_article_benef table');
        console.log('   - Created trigger to update qte_recue on reception changes');
        console.log('   - Created 4 reporting views for quantitative and monetary follow-up');

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('❌ Migration failed:', err.message);
        console.error(err);
    } finally {
        client.release();
        process.exit(0);
    }
}

runMigration();