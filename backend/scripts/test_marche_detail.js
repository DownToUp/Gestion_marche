const pool = require('../config/db');

async function testMarcheDetail() {
    const marcheId = 4;
    
    try {
        console.log(`\n🔍 Test récupération détail marché ${marcheId}...\n`);
        
        // 1. Vérifier que le marché existe
        const marcheCheck = await pool.query('SELECT * FROM marche_unified WHERE id = $1', [marcheId]);
        if (marcheCheck.rows.length === 0) {
            console.log('❌ Marché non trouvé');
            return;
        }
        console.log('✅ Marché trouvé:', marcheCheck.rows[0]);
        
        // 2. Vérifier la structure de lot_article
        const columnCheck = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'lot_article' 
            AND column_name IN ('id_m_bc', 'codart', 'prix_unitaire')
        `);
        console.log('\n📋 Colonnes de lot_article:');
        columnCheck.rows.forEach(r => console.log(`  - ${r.column_name}`));
        
        // 3. Vérifier les lots
        const lotsCheck = await pool.query('SELECT * FROM lot WHERE id_marche = $1', [marcheId]);
        console.log(`\n📦 Lots trouvés: ${lotsCheck.rows.length}`);
        lotsCheck.rows.forEach(lot => console.log(`  - ${lot.nom_lot} (ID: ${lot.id_lot})`));
        
        // 4. Vérifier article_marche_bcm
        const bcmCheck = await pool.query('SELECT COUNT(*) as count FROM article_marche_bcm WHERE id_marche = $1', [marcheId]);
        console.log(`\n📝 Articles dans article_marche_bcm: ${bcmCheck.rows[0].count}`);
        
        // 5. Tester la requête complète
        console.log('\n🧪 Test requête getMarcheFullDetail...');
        const testQuery = `
            SELECT m.id as id_doc, m.reference, m.date_marche as date_doc, m.objet, m.montant as total_marche,
                   m.fournisseur as fournisseur_nom, m.type_achat, m.etat_de_marche as etat,
                   m.code_famille as famille_nom, m.objet_de_marche, m.date_expiration_marche
            FROM marche_unified m
            WHERE m.id = $1
        `;
        const { rows } = await pool.query(testQuery, [marcheId]);
        console.log('✅ Requête marché OK:', rows[0]);
        
    } catch (error) {
        console.error('❌ Erreur:', error.message);
        console.error('Stack:', error.stack);
    } finally {
        await pool.end();
        process.exit(0);
    }
}

testMarcheDetail();


