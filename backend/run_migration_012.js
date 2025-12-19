const pool = require('./config/db');
const fs = require('fs');
const path = require('path');

async function runMigration012() {
    const migrationFile = path.join(__dirname, 'migrations', '012_fix_schema_inconsistencies.sql');

    try {
        console.log('🚀 Running migration 012: Fix schema inconsistencies\n');

        const sql = fs.readFileSync(migrationFile, 'utf8');

        await pool.query(sql);

        console.log('✅ Migration 012 completed successfully');

    } catch (err) {
        console.error('❌ Error running migration 012:', err.message);
        console.error(err);
        process.exit(1);
    } finally {
        process.exit(0);
    }
}

runMigration012();