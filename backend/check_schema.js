const { Pool } = require('pg');

const pool = new Pool({
    user: 'raouf',
    host: 'localhost',
    database: 'Gestion_marches',
    password: '12345678',
    port: 5432,
});

async function checkSchema() {
    try {
        // Check if ligne_article_marche exists
        const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema='public' AND table_name IN ('ligne_article_marche', 'beneficiaire')
      ORDER BY table_name
    `);

        console.log('Tables trouvées:');
        tables.rows.forEach(t => console.log(`- ${t.table_name}`));

        if (tables.rows.some(t => t.table_name === 'ligne_article_marche')) {
            const cols = await pool.query(`
        SELECT column_name, data_type, column_default
        FROM information_schema.columns 
        WHERE table_name='ligne_article_marche' 
        ORDER BY ordinal_position
      `);
            console.log('\nColonnes de ligne_article_marche:');
            cols.rows.forEach(c => console.log(`  ${c.column_name}: ${c.data_type}`));
        }

    } catch (error) {
        console.error('Erreur:', error.message);
    } finally {
        await pool.end();
    }
}

checkSchema();
