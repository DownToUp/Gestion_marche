const pool = require('./config/db');

async function getCreateStatement(tableName) {
    // This is a rough approximation as getting the actual CREATE TABLE in pg without pg_dump is hard
    const res = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = $1
        ORDER BY ordinal_position
    `, [tableName]);

    console.log(`Table: ${tableName}`);
    res.rows.forEach(r => {
        console.log(`  ${r.column_name} ${r.data_type} ${r.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`);
    });
}

async function run() {
    try {
        await getCreateStatement('commande');
        console.log('---');
        await getCreateStatement('artcommande');
        process.exit(0);
    } catch (e) { console.error(e); process.exit(1); }
}

run();
