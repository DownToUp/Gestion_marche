const pool = require('./config/db');

async function checkFamilies() {
    try {
        console.log('--- Families and Article Counts ---');
        const { rows } = await pool.query(`
      SELECT f.codfam, f.famille, COUNT(a.codart) as article_count
      FROM famille f
      LEFT JOIN article a ON f.codfam = a.codfam
      GROUP BY f.codfam, f.famille
      ORDER BY f.codfam
    `);
        console.table(rows);
        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

checkFamilies();
