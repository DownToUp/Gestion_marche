const pool = require('./config/db');

async function applySchemaUpdates() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        console.log('Applying schema updates...');

        // 1. Add codbeni to commande if not exists
        // We check if column exists first to avoid errors on re-run
        const checkCmd = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='commande' AND column_name='codbeni'
    `);
        if (checkCmd.rowCount === 0) {
            await client.query('ALTER TABLE commande ADD COLUMN codbeni INTEGER REFERENCES beneficiaire(codbeni)');
            console.log('✅ Added codbeni to commande table.');
        } else {
            console.log('ℹ️ codbeni already exists in commande table.');
        }

        // 2. Add qte_servie to artetatbesoin if not exists
        const checkBesoin = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='artetatbesoin' AND column_name='qte_servie'
    `);
        if (checkBesoin.rowCount === 0) {
            await client.query('ALTER TABLE artetatbesoin ADD COLUMN qte_servie NUMERIC(12,2) DEFAULT 0');
            console.log('✅ Added qte_servie to artetatbesoin table.');
        } else {
            console.log('ℹ️ qte_servie already exists in artetatbesoin table.');
        }

        await client.query('COMMIT');
        console.log('🎉 Schema updates applied successfully.');
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('❌ Error applying schema updates:', err);
    } finally {
        client.release();
        process.exit();
    }
}

applySchemaUpdates();
