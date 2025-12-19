const pool = require('./backend/config/db');

async function checkMarches() {
    try {
        const res = await pool.query("SELECT id, reference, objet FROM marche_unified ORDER BY id DESC LIMIT 5");
        console.log('📋 Derniers marchés dans la base:');
        res.rows.forEach(row => {
            console.log(`   - ID ${row.id}: ${row.reference} - ${row.objet ? row.objet.substring(0, 50) : 'N/A'}`);
        });
    } catch (err) {
        console.error('❌ Erreur:', err.message);
    } finally {
        pool.end();
    }
}

checkMarches();