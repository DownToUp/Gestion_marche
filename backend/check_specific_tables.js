const pool = require('./config/db');

async function checkColumns() {
    try {
        const tables = ['article_marche_bcm', 'lot', 'ligne_article_lot', 'lot_article', 'lot_article_benef'];
        for (const table of tables) {
            const res = await pool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = $1
      `, [table]);
            console.log(`\nColumns for ${table}:`);
            if (res.rows.length === 0) console.log('  (Table not found)');
            res.rows.forEach(r => console.log(`  - ${r.column_name} (${r.data_type})`));
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkColumns();
