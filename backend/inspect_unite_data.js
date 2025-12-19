const pool = require('./config/db');

async function inspectUniteData() {
    try {
        const res = await pool.query('SELECT * FROM unite LIMIT 1');
        console.log('Unite table sample:', res.rows);
        if (res.fields) {
            console.log('Unite columns:', res.fields.map(f => f.name));
        }
    } catch (err) {
        console.error(err);
    } finally {
        pool.end();
    }
}

inspectUniteData();
