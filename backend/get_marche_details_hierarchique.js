const pool = require('./config/db');

async function getMarcheDetailsHierarchique(marcheId) {
    try {
        console.log(`🔍 RÉCUPÉRATION DES DÉTAILS HIÉRARCHIQUES DU MARCHÉ ${marcheId}\n`);

        // Requête principale pour obtenir la structure complète
        const query = `
            SELECT
                -- Informations du marché
                mu.id as marche_id,
                mu.reference as marche_reference,
                mu.type_achat,
                mu.objet as marche_objet,
                mu.montant as marche_montant_total,
                mu.fournisseur,
                mu.etat_de_marche,

                -- Informations du lot
                l.id_lot,
                l.numero_lot,
                l.designation as lot_designation,
                l.localisation as lot_localisation,
                l.montant_lot,

                -- Informations de l'article
                amb.codart,
                a.designation as article_designation,
                amb.prix as prix_unitaire,
                amb.unite,
                la.qte_globale as quantite_totale_lot,

                -- Informations du bénéficiaire
                b.codbeni,
                b.beneficiaire as nom_beneficiaire,
                lab.qte_affectee as quantite_beneficiaire,

                -- Calculs financiers
                (amb.prix * lab.qte_affectee) as montant_beneficiaire,
                (amb.prix * la.qte_globale) as montant_total_article_lot,

                -- Informations de commande (si existe)
                c.numcommande,
                c.reference as commande_reference,
                c.datcommande,

                -- Informations de réception (si existe)
                r.id as reception_id,
                r.date_reception,
                r.reference_bl

            FROM marche_unified mu

            -- Jointure avec les lots
            LEFT JOIN lot l ON l.id_marche = mu.id

            -- Jointure avec les articles du marché
            LEFT JOIN article_marche_bcm amb ON amb.id_marche = mu.id

            -- Jointure avec les articles dans les lots
            LEFT JOIN lot_article la ON la.id_m_bc = amb.id_m_bc AND la.id_lot = l.id_lot

            -- Jointure avec l'allocation aux bénéficiaires
            LEFT JOIN lot_article_benef lab ON lab.id_lot_article = la.id_lot_article

            -- Jointure avec les bénéficiaires
            LEFT JOIN beneficiaire b ON b.codbeni = lab.id_beneficiaire

            -- Jointure avec les articles (pour le nom)
            LEFT JOIN article a ON a.codart = amb.codart

            -- Jointure avec les commandes (optionnel)
            LEFT JOIN commande c ON c.id_marche = mu.id AND c.id_lot = l.id_lot AND c.id_beneficiaire = b.codbeni

            -- Jointure avec les réceptions (optionnel)
            LEFT JOIN reception r ON r.id_commande = c.numcommande

            WHERE mu.id = $1

            ORDER BY
                l.numero_lot,
                amb.codart,
                b.beneficiaire
        `;

        const result = await pool.query(query, [marcheId]);

        if (result.rows.length === 0) {
            console.log('❌ Aucun marché trouvé avec cet ID');
            return null;
        }

        // Structurer les données de manière hiérarchique
        const marcheDetails = {
            marche: {
                id: result.rows[0].marche_id,
                reference: result.rows[0].marche_reference,
                type_achat: result.rows[0].type_achat,
                objet: result.rows[0].marche_objet,
                montant_total: result.rows[0].marche_montant_total,
                fournisseur: result.rows[0].fournisseur,
                etat: result.rows[0].etat_de_marche
            },
            lots: []
        };

        // Grouper par lot
        const lotsMap = new Map();

        result.rows.forEach(row => {
            if (!row.id_lot) return; // Pas de lot défini

            if (!lotsMap.has(row.id_lot)) {
                lotsMap.set(row.id_lot, {
                    id_lot: row.id_lot,
                    numero_lot: row.numero_lot,
                    designation: row.lot_designation,
                    localisation: row.lot_localisation,
                    montant_lot: row.montant_lot,
                    articles: new Map()
                });
            }

            const lot = lotsMap.get(row.id_lot);

            // Grouper par article dans le lot
            if (row.codart && !lot.articles.has(row.codart)) {
                lot.articles.set(row.codart, {
                    codart: row.codart,
                    designation: row.article_designation,
                    prix_unitaire: row.prix_unitaire,
                    unite: row.unite,
                    quantite_totale_lot: row.quantite_totale_lot,
                    montant_total_article_lot: row.montant_total_article_lot,
                    beneficiaires: []
                });
            }

            // Ajouter le bénéficiaire si défini
            if (row.codart && row.codbeni) {
                const article = lot.articles.get(row.codart);
                article.beneficiaires.push({
                    codbeni: row.codbeni,
                    nom_beneficiaire: row.nom_beneficiaire,
                    quantite_affectee: row.quantite_beneficiaire,
                    montant_beneficiaire: row.montant_beneficiaire,
                    commande: row.numcommande ? {
                        numcommande: row.numcommande,
                        reference: row.commande_reference,
                        date: row.datcommande
                    } : null,
                    reception: row.reception_id ? {
                        id: row.reception_id,
                        date_reception: row.date_reception,
                        reference_bl: row.reference_bl
                    } : null
                });
            }
        });

        // Convertir la Map en array pour la réponse
        marcheDetails.lots = Array.from(lotsMap.values()).map(lot => ({
            ...lot,
            articles: Array.from(lot.articles.values())
        }));

        return marcheDetails;

    } catch (error) {
        console.error('❌ Erreur lors de la récupération des détails:', error.message);
        throw error;
    }
}

// Fonction pour afficher les détails de manière formatée
function afficherDetailsMarche(details) {
    console.log('🏗️ DÉTAILS DU MARCHÉ:', details.marche.reference);
    console.log('='.repeat(80));
    console.log(`Type: ${details.marche.type_achat}`);
    console.log(`Objet: ${details.marche.objet}`);
    console.log(`Fournisseur: ${details.marche.fournisseur}`);
    console.log(`Montant total: ${details.marche.montant_total} DT`);
    console.log(`État: ${details.marche.etat}`);
    console.log('');

    details.lots.forEach((lot, index) => {
        console.log(`📍 LOT ${index + 1}: ${lot.designation} (${lot.localisation})`);
        console.log(`   Numéro: ${lot.numero_lot}`);
        console.log(`   Montant lot: ${lot.montant_lot} DT`);
        console.log('');

        lot.articles.forEach(article => {
            console.log(`   📦 ARTICLE: ${article.codart} - ${article.designation}`);
            console.log(`      Prix unitaire: ${article.prix_unitaire} DT/${article.unite}`);
            console.log(`      Quantité totale dans le lot: ${article.quantite_totale_lot} ${article.unite}`);
            console.log(`      Montant total article/lot: ${article.montant_total_article_lot} DT`);
            console.log('');

            article.beneficiaires.forEach(benef => {
                console.log(`      👤 BÉNÉFICIAIRE: ${benef.nom_beneficiaire}`);
                console.log(`         Quantité affectée: ${benef.quantite_affectee} ${article.unite}`);
                console.log(`         Montant: ${benef.montant_beneficiaire} DT`);

                if (benef.commande) {
                    console.log(`         📋 Commande: ${benef.commande.reference} (${benef.commande.date})`);
                } else {
                    console.log(`         📋 Commande: Non créée`);
                }

                if (benef.reception) {
                    console.log(`         📦 Réception: ${benef.reception.reference_bl} (${benef.reception.date_reception})`);
                } else {
                    console.log(`         📦 Réception: Non effectuée`);
                }
                console.log('');
            });
        });

        console.log('-'.repeat(60));
    });
}

// Test de la fonction
async function testDetailsMarche() {
    try {
        // Utiliser le premier marché disponible
        const marches = await pool.query('SELECT id, reference FROM marche_unified LIMIT 1');

        if (marches.rows.length === 0) {
            console.log('❌ Aucun marché trouvé dans la base');
            return;
        }

        const marcheId = marches.rows[0].id;
        console.log(`Test avec le marché: ${marches.rows[0].reference} (ID: ${marcheId})`);
        console.log('');

        const details = await getMarcheDetailsHierarchique(marcheId);

        if (details) {
            afficherDetailsMarche(details);
        }

    } catch (error) {
        console.error('Erreur lors du test:', error.message);
    } finally {
        pool.end();
    }
}

// Exécuter le test si appelé directement
if (require.main === module) {
    testDetailsMarche();
}

module.exports = { getMarcheDetailsHierarchique, afficherDetailsMarche };