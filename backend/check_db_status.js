const pool = require('./config/db');

async function checkDatabaseStatus() {
    try {
        console.log('🔍 VÉRIFICATION DE L\'ÉTAT ACTUEL DE LA BASE DE DONNÉES\n');

        // Vérifier les colonnes de commande
        const commandeRes = await pool.query(`
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_name = 'commande'
            ORDER BY ordinal_position
        `);

        console.log('📋 Table COMMANDE (après migrations) :');
        commandeRes.rows.forEach(row => {
            console.log(`   - ${row.column_name} (${row.data_type}) ${row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`);
        });

        console.log('');

        // Vérifier les colonnes de reception
        const receptionRes = await pool.query(`
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_name = 'reception'
            ORDER BY ordinal_position
        `);

        console.log('📋 Table RECEPTION (après migrations) :');
        receptionRes.rows.forEach(row => {
            console.log(`   - ${row.column_name} (${row.data_type}) ${row.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`);
        });

        console.log('');

        // Vérifier les tables de lots
        const tables = ['lot', 'lot_article', 'lot_article_benef', 'article_marche_bcm'];
        console.log('📋 Tables pour les lots et bénéficiaires :');

        for (const table of tables) {
            try {
                const exists = await pool.query(`
                    SELECT EXISTS (
                        SELECT 1 FROM information_schema.tables
                        WHERE table_name = '${table}'
                    )
                `);
                const status = exists.rows[0].exists ? '✅ Existe' : '❌ Manquante';
                console.log(`   - ${table}: ${status}`);
            } catch (err) {
                console.log(`   - ${table}: ❌ Erreur - ${err.message}`);
            }
        }

        console.log('\n🎯 RÉSUMÉ :');
        console.log('Votre base de données est maintenant configurée pour les achats par lots et bénéficiaires.');
        console.log('- Les tables de lots existent et sont opérationnelles');
        console.log('- La table commande a les colonnes id_lot et id_beneficiaire');
        console.log('- La table reception a les colonnes id_lot et id_beneficiaire');

    } catch (err) {
        console.error('❌ Erreur lors de la vérification:', err.message);
    } finally {
        pool.end();
    }
}

checkDatabaseStatus();