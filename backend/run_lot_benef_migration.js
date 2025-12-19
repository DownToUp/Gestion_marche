const pool = require('./config/db');
const fs = require('fs');

async function runLotBenefMigration() {
    try {
        console.log('🚀 Running lot_beneficiaire migration...\n');

        const sql = fs.readFileSync('./migrations/010_create_lot_beneficiaire_table.sql', 'utf8');

        await pool.query(sql);

        console.log('✅ Migration completed successfully!');

        // Verify the table was created
        const result = await pool.query(`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema='public' AND table_name='lot_beneficiaire'
        `);

        if (result.rows.length > 0) {
            console.log('✅ Table lot_beneficiaire created successfully');
        } else {
            console.log('❌ Table lot_beneficiaire was not created');
        }

    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        console.error(error);
    } finally {
        process.exit(0);
    }
}

runLotBenefMigration();