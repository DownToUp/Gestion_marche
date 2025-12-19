const pool = require('./config/db');
const fs = require('fs');
const path = require('path');

async function runMigrations() {
    const migrationsDir = path.join(__dirname, 'migrations');

    try {
        console.log('🚀 EXÉCUTION DES MIGRATIONS\n');
        console.log('='.repeat(80));

        // Get all SQL files
        const files = fs.readdirSync(migrationsDir)
            .filter(f => f.endsWith('.sql'))
            .sort();

        if (files.length === 0) {
            console.log('❌ Aucun fichier de migration trouvé');
            return;
        }

        console.log(`📋 ${files.length} migration(s) trouvée(s):\n`);
        files.forEach(f => console.log(`   - ${f}`));
        console.log('');

        // Run each migration
        for (const file of files) {
            console.log(`\n🔧 Exécution: ${file}`);
            console.log('-'.repeat(80));

            const filePath = path.join(migrationsDir, file);
            const sql = fs.readFileSync(filePath, 'utf8');

            try {
                await pool.query(sql);
                console.log(`✅ ${file} - Succès`);
            } catch (err) {
                console.error(`❌ ${file} - Erreur:`, err.message);
                throw err;
            }
        }

        console.log('\n' + '='.repeat(80));
        console.log('✅ TOUTES LES MIGRATIONS ONT ÉTÉ EXÉCUTÉES AVEC SUCCÈS');

    } catch (err) {
        console.error('\n❌ Erreur lors de l\'exécution des migrations:', err.message);
        console.error(err);
        process.exit(1);
    } finally {
        process.exit(0);
    }
}

runMigrations();
