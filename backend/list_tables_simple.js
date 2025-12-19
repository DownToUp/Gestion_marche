const pool = require('./config/db');

async function checkTables() {
    try {
        const tablesRes = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);
        console.log('Tables found:');
        tablesRes.rows.forEach(r => console.log(`- ${r.table_name}`));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkTables();
