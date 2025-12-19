const pool = require('./config/db');

async function checkAllTables() {
    const tables = [
        'marche',
        'fournisseur',
        'beneficiaire',
        'article',
        'famille',
        'unite',
        'art_document',
        'artcommande',
        'commande',
        'etatbesoin',
        'artetatbesoin'
    ];

    try {
        console.log('🔍 VÉRIFICATION STRUCTURE DE TOUTES LES TABLES\n');
        console.log('='.repeat(80));

        for (const table of tables) {
            // Check if table exists
            const exists = await pool.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = $1
                );
            `, [table]);

            if (!exists.rows[0].exists) {
                console.log(`\n❌ Table "${table}" n'existe pas`);
                continue;
            }

            // Get columns
            const columns = await pool.query(`
                SELECT 
                    column_name, 
                    data_type,
                    character_maximum_length,
                    is_nullable,
                    column_default
                FROM information_schema.columns
                WHERE table_name = $1
                ORDER BY ordinal_position
            `, [table]);

            console.log(`\n✅ Table: ${table.toUpperCase()}`);
            console.log('-'.repeat(80));
            console.table(columns.rows.map(col => ({
                Colonne: col.column_name,
                Type: col.data_type,
                Nullable: col.is_nullable,
                Default: col.column_default ? col.column_default.substring(0, 30) : null
            })));

            // Get row count
            const count = await pool.query(`SELECT COUNT(*) as total FROM ${table}`);
            console.log(`📊 Nombre de lignes: ${count.rows[0].total}`);

            // Sample data (first 2 rows)
            if (parseInt(count.rows[0].total) > 0) {
                const sample = await pool.query(`SELECT * FROM ${table} LIMIT 2`);
                console.log('\n📦 Données exemple:');
                console.table(sample.rows);
            }
        }

        console.log('\n' + '='.repeat(80));
        console.log('✅ VÉRIFICATION TERMINÉE');

    } catch (err) {
        console.error('❌ Erreur:', err.message);
        console.error(err);
    } finally {
        process.exit();
    }
}

checkAllTables();
