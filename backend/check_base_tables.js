const pool = require('./config/db');

async function checkBaseTables() {
    const tables = ['lot', 'projet', 'famille'];

    try {
        console.log('🔍 VÉRIFICATION TABLES DONNÉES DE BASE\n');

        for (const table of tables) {
            const exists = await pool.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = $1
                );
            `, [table]);

            if (exists.rows[0].exists) {
                console.log(`✅ Table ${table} existe`);

                // Get columns
                const columns = await pool.query(`
                    SELECT column_name, data_type
                    FROM information_schema.columns
                    WHERE table_name = $1
                    ORDER BY ordinal_position
                `, [table]);

                console.log(`   Colonnes:`, columns.rows.map(c => c.column_name).join(', '));

                // Count rows
                const count = await pool.query(`SELECT COUNT(*) as total FROM ${table}`);
                console.log(`   Lignes: ${count.rows[0].total}\n`);
            } else {
                console.log(`❌ Table ${table} n'existe pas\n`);
            }
        }

    } catch (err) {
        console.error('❌ Erreur:', err.message);
    } finally {
        process.exit();
    }
}

checkBaseTables();
