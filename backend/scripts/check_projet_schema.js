const pool = require('../config/db');

async function checkProjet() {
    try {
        const res = await pool.query(`
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns 
            WHERE table_name = 'projet'
            ORDER BY ordinal_position
        `);

        console.log('Projet table columns:');
        res.rows.forEach(c => {
            console.log(`  ${c.column_name} (${c.data_type}) ${c.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'}`);
        });

        // Check primary key
        const pkRes = await pool.query(`
            SELECT a.attname
            FROM pg_index i
            JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
            WHERE i.indrelid = 'projet'::regclass AND i.indisprimary
        `);

        console.log('\nPrimary key:');
        pkRes.rows.forEach(r => console.log(`  ${r.attname}`));

        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
}

checkProjet();
