const { Pool } = require('pg');

const pool = new Pool({
    user: 'raouf',
    host: 'localhost',
    database: 'Gestion_marches',
    password: '12345678',
    port: 5432,
});

async function checkMarcheSchema() {
    try {
        // Check marche table structure
        const cols = await pool.query(`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns 
      WHERE table_name='marche' 
      ORDER BY ordinal_position
    `);

        console.log('📋 Structure de la table MARCH:');
        cols.rows.forEach(c => {
            console.log(`  - ${c.column_name}: ${c.data_type}${c.column_default ? ` (default: ${c.column_default})` : ''}`);
        });

        // Check if there are any foreign key references
        const fks = await pool.query(`
      SELECT 
        tc.constraint_name, 
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name 
      FROM information_schema.table_constraints AS tc 
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY' 
        AND tc.table_name='marche'
    `);

        console.log('\n🔗 Clés étrangères:');
        if (fks.rows.length === 0) {
            console.log('  Aucune');
        } else {
            fks.rows.forEach(fk => {
                console.log(`  ${fk.column_name} -> ${fk.foreign_table_name}(${fk.foreign_column_name})`);
            });
        }

    } catch (error) {
        console.error('Erreur:', error.message);
    } finally {
        await pool.end();
    }
}

checkMarcheSchema();
