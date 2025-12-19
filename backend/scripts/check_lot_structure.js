const pool = require('../config/db');

async function checkLotStructure() {
    try {
        console.log('\n🔍 Vérification structure table lot...\n');
        
        // Vérifier les colonnes de lot
        const columns = await pool.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'lot'
            ORDER BY ordinal_position
        `);
        
        console.log('📋 Colonnes de la table lot:');
        columns.rows.forEach(col => {
            console.log(`  - ${col.column_name} (${col.data_type})`);
        });
        
        // Vérifier les données
        const lots = await pool.query('SELECT * FROM lot LIMIT 5');
        console.log(`\n📦 Exemples de lots (${lots.rows.length} trouvés):`);
        lots.rows.forEach(lot => {
            console.log('  ', lot);
        });
        
    } catch (error) {
        console.error('❌ Erreur:', error.message);
    } finally {
        await pool.end();
        process.exit(0);
    }
}

checkLotStructure();


