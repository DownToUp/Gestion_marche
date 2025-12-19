const pool = require('./config/db');

async function run() {
    try {
        // Check for reception-related tables
        const tables = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name LIKE '%reception%'
            ORDER BY table_name
        `);

        console.log('📋 Tables liées aux réceptions:');
        console.log(tables.rows);

        if (tables.rows.length > 0) {
            for (const table of tables.rows) {
                console.log(`\n🔍 Structure de ${table.table_name}:`);
                const columns = await pool.query(`
                    SELECT column_name, data_type, is_nullable, column_default
                    FROM information_schema.columns
                    WHERE table_name = $1
                    ORDER BY ordinal_position
                `, [table.table_name]);
                console.table(columns.rows);
            }
        } else {
            console.log('❌ Aucune table de réception trouvée.');
            console.log('\n📋 Toutes les tables disponibles:');
            const allTables = await pool.query(`
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public'
                ORDER BY table_name
            `);
            console.table(allTables.rows);
        }

    } catch (err) {
        console.error('❌ Erreur:', err.message);
    } finally {
        process.exit();
    }
}

run();
