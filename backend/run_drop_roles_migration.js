const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  user: 'raouf',
  host: 'localhost',
  database: 'Gestion_marches',
  password: '12345678',
  port: 5432,
});

async function runDropRolesMigration() {
  const client = await pool.connect();

  try {
    console.log('🔄 Running migration to drop role tables...\n');

    // Read the SQL file
    const sqlFilePath = path.join(__dirname, 'migrations', 'drop_role_tables.sql');
    const sql = fs.readFileSync(sqlFilePath, 'utf8');

    await client.query('BEGIN');

    // Execute the SQL
    await client.query(sql);

    await client.query('COMMIT');

    console.log('✅ Role tables dropped successfully!\n');

    // Verify the changes
    const privilegeTableCheck = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema='public' AND table_name='privilege'
    `);

    const privilegeColumnCheck = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name='utilisateur' AND column_name='id_privilege'
    `);

    console.log('📋 Verification:');
    console.log(`  Privilege table exists: ${privilegeTableCheck.rows.length > 0 ? '❌ Still exists' : '✅ Removed'}`);
    console.log(`  id_privilege column exists: ${privilegeColumnCheck.rows.length > 0 ? '❌ Still exists' : '✅ Removed'}`);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('\n❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    client.release();
    await pool.end();
  }
}

runDropRolesMigration();