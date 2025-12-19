const pool = require('../config/db');
const marcheController = require('../controllers/marche.controller');

async function test() {
    const req = { params: { id: 4 } };
    const res = {
        status: (code) => ({
            json: (data) => {
                console.log('\n✅ Réponse:', JSON.stringify(data, null, 2));
            }
        })
    };
    
    try {
        await marcheController.getMarcheFullDetail(req, res);
    } catch (error) {
        console.error('❌ Erreur:', error.message);
        console.error(error.stack);
    } finally {
        await pool.end();
        process.exit(0);
    }
}

test();


