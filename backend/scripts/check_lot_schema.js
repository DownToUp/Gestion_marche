const pool = require('../config/db');

async function checkTables() {
    try {
        const res = await pool.query(`
            SELECT table_name, column_name 
            FROM information_schema.columns 
            WHERE table_name IN ('lot', 'marche_details', 'ligne_article_beneficiaire')
            ORDER BY table_name, ordinal_position
        `);

        let current = '';
        res.rows.forEach(c => {
            if (c.table_name !== current) {
                console.log(`\n${c.table_name}:`);
                current = c.table_name;
            }
            console.log(`  ${c.column_name}`);
        });

        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
}

checkTables();
