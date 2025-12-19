const pool = require('./config/db');
const fs = require('fs');

async function runReceptionMigration() {
    try {
        console.log('🔧 Exécution de la migration réception pour lots et bénéficiaires...');

        const sql = fs.readFileSync('./migrations/007_adapt_reception_for_lot_benef.sql', 'utf8');

        await pool.query(sql);

        console.log('✅ Migration réception exécutée avec succès');

        // Vérifier les colonnes ajoutées
        const res = await pool.query(`
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_name = 'reception'
            ORDER BY ordinal_position
        `);

        console.log('\n📋 Colonnes de la table reception après migration:');
        res.rows.forEach(row => {
            console.log(`- ${row.column_name} (${row.data_type}) ${row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`);
        });

    } catch (err) {
        console.error('❌ Erreur lors de la migration:', err.message);
    } finally {
        pool.end();
    }
}

runReceptionMigration();