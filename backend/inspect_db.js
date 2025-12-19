const pool = require('./config/db');

async function inspectTable(tableName) {
    try {
        const res = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = $1;
    `, [tableName]);
        console.log(`\nTable: ${tableName}`);
        res.rows.forEach(row => console.log(` - ${row.column_name} (${row.data_type})`));
    } catch (err) {
        console.error(err);
    }
}

async function run() {
    await inspectTable('artcommande');
    process.exit();
}

run();
