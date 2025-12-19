const pool = require('./config/db');

async function testApiHierarchique() {
    try {
        console.log('🧪 TEST DE L\'API DÉTAILS HIÉRARCHIQUES\n');

        // Tester avec un marché existant
        const marcheQuery = await pool.query('SELECT id, reference FROM marche_unified LIMIT 1');

        if (marcheQuery.rows.length === 0) {
            console.log('❌ Aucun marché trouvé pour le test');
            return;
        }

        const marcheId = marcheQuery.rows[0].id;
        console.log(`📋 Test avec le marché: ${marcheQuery.rows[0].reference} (ID: ${marcheId})`);

        // Simuler l'appel à la fonction du contrôleur
        const marcheController = require('./controllers/marche.controller');

        // Créer un mock de req/res
        const req = { params: { id: marcheId } };
        const res = {
            json: (data) => {
                console.log('\n✅ API RESPONSE SUCCESSFUL');
                console.log('📊 Structure reçue:');
                console.log('- Marché:', data.marche.reference);
                console.log('- Nombre de lots:', data.lots.length);

                if (data.lots.length > 0) {
                    const premierLot = data.lots[0];
                    console.log(`- Premier lot: ${premierLot.designation} (${premierLot.numero_lot})`);
                    console.log(`- Articles dans ce lot: ${premierLot.articles.length}`);

                    if (premierLot.articles.length > 0) {
                        const premierArticle = premierLot.articles[0];
                        console.log(`- Premier article: ${premierArticle.codart} - ${premierArticle.designation}`);
                        console.log(`- Bénéficiaires pour cet article: ${premierArticle.beneficiaires.length}`);

                        if (premierArticle.beneficiaires.length > 0) {
                            const premierBenef = premierArticle.beneficiaires[0];
                            console.log(`- Premier bénéficiaire: ${premierBenef.nom_beneficiaire}`);
                            console.log(`- Quantité affectée: ${premierBenef.quantite_affectee} ${premierArticle.unite}`);
                            console.log(`- Montant: ${premierBenef.montant_beneficiaire} DT`);
                            console.log(`- Commande: ${premierBenef.commande ? 'Oui' : 'Non'}`);
                            console.log(`- Réception: ${premierBenef.reception ? 'Oui' : 'Non'}`);
                        }
                    }
                }

                if (data.resume) {
                    console.log('\n💰 RÉSUMÉ FINANCIER:');
                    console.log(`- Total commandé: ${data.resume.total_commande.quantite} unités - ${data.resume.total_commande.montant} DT`);
                    console.log(`- Total reçu: ${data.resume.total_recu.quantite} unités - ${data.resume.total_recu.montant} DT`);
                    console.log(`- En attente: ${data.resume.en_attente.quantite} unités - ${data.resume.en_attente.montant} DT`);
                }

                console.log('\n✅ TEST RÉUSSI - L\'API retourne la structure hiérarchique demandée !');
            },
            status: (code) => ({
                json: (data) => {
                    console.log(`❌ API ERROR ${code}:`, data);
                }
            })
        };

        // Appeler la fonction du contrôleur
        await marcheController.getMarcheDetailsHierarchiques(req, res);

    } catch (error) {
        console.error('❌ Erreur lors du test:', error.message);
    } finally {
        pool.end();
    }
}

testApiHierarchique();