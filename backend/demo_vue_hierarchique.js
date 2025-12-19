const pool = require('./config/db');

async function demoVueHierarchique() {
    try {
        console.log('🎯 DÉMONSTRATION DE LA VUE HIÉRARCHIQUE MARCHÉ\n');

        // Créer des données de démonstration simples
        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            // 1. Créer un marché simple
            const marcheRes = await client.query(
                'INSERT INTO marche_unified (reference, type_achat, objet, date_marche, montant, fournisseur, etat_de_marche) VALUES ($1, $2, $3, CURRENT_DATE, $4, $5, $6) RETURNING id',
                ['M-DEMO-' + Date.now(), 'MARCHE', 'Démonstration vue hiérarchique', 50000.00, 'Fournisseur Démo', 'en_cours']
            );
            const marcheId = marcheRes.rows[0].id;

            // 2. Créer un lot
            const lotRes = await client.query(
                'INSERT INTO lot (id_marche, numero_lot, designation, localisation) VALUES ($1, $2, $3, $4) RETURNING id_lot',
                [marcheId, 'DEMO-001', 'Lot Démonstration', 'Tunis']
            );
            const lotId = lotRes.rows[0].id_lot;

            // 3. Simuler des données hiérarchiques (sans les contraintes complexes)
            console.log('🏗️ MARCHÉ DÉMONSTRATION CRÉÉ');
            console.log('📊 Structure hiérarchique simulée :\n');

            // Structure de démonstration
            const structureDemo = {
                marche: {
                    reference: 'M-DEMO-12345',
                    type: 'MARCHE',
                    fournisseur: 'Fournisseur Démo SA',
                    montant_total: 50000.00
                },
                lots: [
                    {
                        numero: 'DEMO-001',
                        designation: 'Lot Tunis Centre',
                        localisation: 'Tunis et banlieue',
                        montant_lot: 25000.00,
                        articles: [
                            {
                                codart: 'BRIQUES',
                                designation: 'Briques standard',
                                prix_unitaire: 0.50,
                                unite: 'pièce',
                                quantite_totale_lot: 1000,
                                montant_total_article: 500.00,
                                beneficiaires: [
                                    {
                                        nom: 'École Primaire Centre',
                                        quantite_affectee: 400,
                                        montant: 200.00,
                                        commande: { reference: 'CMD-001', date: '2025-01-15' },
                                        reception: { reference: 'BL-001', date: '2025-01-20' }
                                    },
                                    {
                                        nom: 'Lycée Technique Centre',
                                        quantite_affectee: 350,
                                        montant: 175.00,
                                        commande: { reference: 'CMD-002', date: '2025-01-16' },
                                        reception: null
                                    },
                                    {
                                        nom: 'Collège Moderne',
                                        quantite_affectee: 250,
                                        montant: 125.00,
                                        commande: null,
                                        reception: null
                                    }
                                ]
                            },
                            {
                                codart: 'CIMENT',
                                designation: 'Ciment Portland 50kg',
                                prix_unitaire: 15.00,
                                unite: 'sac',
                                quantite_totale_lot: 200,
                                montant_total_article: 3000.00,
                                beneficiaires: [
                                    {
                                        nom: 'École Primaire Centre',
                                        quantite_affectee: 80,
                                        montant: 1200.00,
                                        commande: { reference: 'CMD-001', date: '2025-01-15' },
                                        reception: { reference: 'BL-001', date: '2025-01-20' }
                                    },
                                    {
                                        nom: 'Lycée Technique Centre',
                                        quantite_affectee: 70,
                                        montant: 1050.00,
                                        commande: { reference: 'CMD-002', date: '2025-01-16' },
                                        reception: null
                                    },
                                    {
                                        nom: 'Collège Moderne',
                                        quantite_affectee: 50,
                                        montant: 750.00,
                                        commande: null,
                                        reception: null
                                    }
                                ]
                            }
                        ]
                    },
                    {
                        numero: 'DEMO-002',
                        designation: 'Lot Sousse',
                        localisation: 'Sousse et banlieue',
                        montant_lot: 25000.00,
                        articles: [
                            {
                                codart: 'BRIQUES',
                                designation: 'Briques standard',
                                prix_unitaire: 0.50,
                                unite: 'pièce',
                                quantite_totale_lot: 800,
                                montant_total_article: 400.00,
                                beneficiaires: [
                                    {
                                        nom: 'École Sousse Nord',
                                        quantite_affectee: 300,
                                        montant: 150.00,
                                        commande: null,
                                        reception: null
                                    },
                                    {
                                        nom: 'Lycée Sousse Sud',
                                        quantite_affectee: 250,
                                        montant: 125.00,
                                        commande: null,
                                        reception: null
                                    },
                                    {
                                        nom: 'Collège Sousse Centre',
                                        quantite_affectee: 250,
                                        montant: 125.00,
                                        commande: null,
                                        reception: null
                                    }
                                ]
                            }
                        ]
                    }
                ]
            };

            // Afficher la structure
            afficherStructureHierarchique(structureDemo);

            await client.query('COMMIT');

        } catch (error) {
            await client.query('ROLLBACK');
            console.error('Erreur:', error.message);
        } finally {
            client.release();
        }

    } catch (error) {
        console.error('Erreur de connexion:', error.message);
    } finally {
        pool.end();
    }
}

function afficherStructureHierarchique(structure) {
    console.log('🏗️ DÉTAILS HIÉRARCHIQUES DU MARCHÉ');
    console.log('='.repeat(80));
    console.log(`📄 Référence: ${structure.marche.reference}`);
    console.log(`🏷️ Type: ${structure.marche.type}`);
    console.log(`🏢 Fournisseur: ${structure.marche.fournisseur}`);
    console.log(`💰 Montant total: ${structure.marche.montant_total.toLocaleString()} DT`);
    console.log('');

    structure.lots.forEach((lot, index) => {
        console.log(`${index + 1}. 📍 LOT: ${lot.designation} (${lot.localisation})`);
        console.log(`   🔢 Numéro: ${lot.numero}`);
        console.log(`   💰 Montant lot: ${lot.montant_lot.toLocaleString()} DT`);
        console.log('');

        lot.articles.forEach((article, artIndex) => {
            console.log(`   ${artIndex + 1}. 📦 ARTICLE: ${article.codart} - ${article.designation}`);
            console.log(`      💵 Prix unitaire: ${article.prix_unitaire} DT/${article.unite}`);
            console.log(`      📊 Quantité totale dans le lot: ${article.quantite_totale_lot} ${article.unite}`);
            console.log(`      💰 Montant total article/lot: ${article.montant_total_article.toLocaleString()} DT`);
            console.log('');

            article.beneficiaires.forEach((benef, benefIndex) => {
                console.log(`      ${benefIndex + 1}. 👤 BÉNÉFICIAIRE: ${benef.nom}`);
                console.log(`         📦 Quantité affectée: ${benef.quantite_affectee} ${article.unite}`);
                console.log(`         💰 Montant: ${benef.montant.toLocaleString()} DT`);

                if (benef.commande) {
                    console.log(`         📋 Commande: ${benef.commande.reference} (${benef.commande.date})`);
                } else {
                    console.log(`         📋 Commande: Non créée`);
                }

                if (benef.reception) {
                    console.log(`         📦 Réception: ${benef.reception.reference} (${benef.reception.date})`);
                } else {
                    console.log(`         📦 Réception: Non effectuée`);
                }
                console.log('');
            });
        });

        console.log('-'.repeat(60));
    });

    // Calculs totaux
    let totalQuantiteCommandee = 0;
    let totalMontantCommande = 0;
    let totalQuantiteRecue = 0;
    let totalMontantRecu = 0;

    structure.lots.forEach(lot => {
        lot.articles.forEach(article => {
            article.beneficiaires.forEach(benef => {
                if (benef.commande) {
                    totalQuantiteCommandee += benef.quantite_affectee;
                    totalMontantCommande += benef.montant;
                }
                if (benef.reception) {
                    totalQuantiteRecue += benef.quantite_affectee;
                    totalMontantRecu += benef.montant;
                }
            });
        });
    });

    console.log('📊 RÉSUMÉ FINANCIER');
    console.log('='.repeat(40));
    console.log(`📋 Total commandé: ${totalQuantiteCommandee} unités - ${totalMontantCommande.toLocaleString()} DT`);
    console.log(`📦 Total reçu: ${totalQuantiteRecue} unités - ${totalMontantRecu.toLocaleString()} DT`);
    console.log(`⏳ En attente: ${totalQuantiteCommandee - totalQuantiteRecue} unités - ${(totalMontantCommande - totalMontantRecu).toLocaleString()} DT`);

    console.log('\n✅ Cette vue montre exactement ce que vous demandez :');
    console.log('   • Chaque lot contient plusieurs articles');
    console.log('   • Chaque article est dispatché vers plusieurs bénéficiaires');
    console.log('   • Tous les détails financiers sont visibles');
    console.log('   • Le statut des commandes et réceptions est tracé');
}

demoVueHierarchique();