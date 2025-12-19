const pool = require('./config/db');

async function checkSchema() {
    try {
        console.log('Checking columns in table "marche"...');
        const { rows } = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'marche';
    `);
        console.table(rows);

        const codfamCol = rows.find(r => r.column_name === 'codfam');
        if (codfamCol) {
            console.log('✅ Column "codfam" exists.');
        } else {
            console.error('❌ Column "codfam" MISSING!');
        }

        process.exit(0);
    } catch (err) {
        console.error('Error checking schema:', err);
        process.exit(1);
    }
}

checkSchema();
