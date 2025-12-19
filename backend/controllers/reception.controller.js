const pool = require('../config/db');
const logger = require('../services/logger.service');

/**
 * Créer une réception (PV) pour une commande
 * Body: { id_commande, reference_bl, date_bl, reference_pv, date_reception, observation, articles }
 * articles: [{ codart, quantite, id_lot_article_benef? }]
 */
exports.createReception = async (req, res) => {
    const { id_commande, reference_bl, date_bl, reference_pv, date_reception, observation, articles } = req.body;

    if (!id_commande || !articles || articles.length === 0) {
        return res.status(400).json({ error: 'Commande et articles requis.' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Get Commande Info (avec lot et bénéficiaire)
        const cmdRes = await client.query(`
            SELECT id_marche, id_lot, id_beneficiaire 
            FROM commande 
            WHERE numcommande = $1
        `, [id_commande]);
        
        if (cmdRes.rows.length === 0) {
            throw new Error('Commande non trouvée');
        }
        
        const { id_marche, id_lot, id_beneficiaire } = cmdRes.rows[0];

        // 2. Create Reception avec lot et bénéficiaire
        const recRes = await client.query(`
            INSERT INTO reception (id_commande, id_lot, id_beneficiaire, reference_bl, date_bl, reference_pv, date_reception, observation)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id
        `, [id_commande, id_lot, id_beneficiaire, reference_bl, date_bl, reference_pv, date_reception, observation]);

        const id_reception = recRes.rows[0].id;

        // 3. Insert Articles avec vérification des quantités commandées
        for (const art of articles) {
            const { codart, quantite, id_lot_article_benef } = art;

            // Vérifier quantité commandée
            const cmdArtRes = await client.query(`
                SELECT ac.quantite as qte_commandee
                FROM artcommande ac
                WHERE ac.numcommande = $1 AND ac.codart = $2
            `, [id_commande, codart]);

            if (cmdArtRes.rows.length === 0) {
                throw new Error(`Article ${codart} non trouvé dans la commande`);
            }

            const qteCommandee = parseFloat(cmdArtRes.rows[0].qte_commandee);
            if (quantite > qteCommandee) {
                throw new Error(`Quantité reçue (${quantite}) dépasse la quantité commandée (${qteCommandee}) pour l'article ${codart}`);
            }

            // Get Price from article_marche_bcm
            const priceRes = await client.query(`
                SELECT prix FROM article_marche_bcm 
                WHERE id_marche = $1 AND codart = $2 
                LIMIT 1
            `, [id_marche, codart]);

            const prix_unitaire = priceRes.rows.length > 0 ? priceRes.rows[0].prix : 0;

            await client.query(`
                INSERT INTO ligne_reception (id_reception, codart, quantite, prix_unitaire, id_lot_article_benef)
                VALUES ($1, $2, $3, $4, $5)
            `, [id_reception, codart, quantite, prix_unitaire, id_lot_article_benef || null]);
        }

        // Check if all ordered quantities have been received to update commande status
        const trackingCheck = await client.query(`
            SELECT
                ac.codart,
                ac.quantite as quantite_commandee,
                COALESCE(SUM(lr.quantite), 0) as quantite_recue_totale
            FROM artcommande ac
            LEFT JOIN ligne_reception lr ON lr.codart = ac.codart
                AND lr.id_reception IN (
                    SELECT r.id FROM reception r WHERE r.id_commande = ac.numcommande
                )
            WHERE ac.numcommande = $1
            GROUP BY ac.codart, ac.quantite
            HAVING ac.quantite > COALESCE(SUM(lr.quantite), 0)
        `, [id_commande]);

        // If no rows returned, all quantities are received
        const isFullyReceived = trackingCheck.rows.length === 0;

        if (isFullyReceived) {
            await client.query(
                'UPDATE commande SET status = $1 WHERE numcommande = $2',
                ['livre', id_commande]
            );
            logger.info(`Commande ${id_commande} marquée comme livrée`);
        }

        await client.query('COMMIT');
        logger.info(`Réception ${id_reception} créée pour commande ${id_commande}, lot ${id_lot}, bénéficiaire ${id_beneficiaire}`);
        res.status(201).json({ message: 'Réception créée', id_reception, status_updated: isFullyReceived ? 'livre' : 'en_cours' });

    } catch (error) {
        await client.query('ROLLBACK');
        logger.error('Erreur création réception', error);
        res.status(500).json({ error: 'Erreur serveur: ' + error.message });
    } finally {
        client.release();
    }
};

/**
 * Get receptions by Commande
 */
exports.getReceptionsByCommande = async (req, res) => {
    const { id_commande } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT * FROM reception WHERE id_commande = $1 ORDER BY date_reception DESC
        `, [id_commande]);
        res.json(rows);
    } catch (error) {
        logger.error('Erreur récupération réceptions', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get receptions by Marche (via Commande)
 */
exports.getReceptionsByMarche = async (req, res) => {
    const { id_marche } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT r.*, c.reference as ref_commande 
            FROM reception r
            JOIN commande c ON r.id_commande = c.numcommande
            WHERE c.id_marche = $1
            ORDER BY r.date_reception DESC
        `, [id_marche]);
        res.json(rows);
    } catch (error) {
        logger.error('Erreur récupération réceptions marché', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.getReceptionDetail = async (req, res) => {
    const { id } = req.params;
    try {
        const recRes = await pool.query('SELECT * FROM reception WHERE id = $1', [id]);
        if (recRes.rows.length === 0) return res.status(404).json({ error: 'Réception non trouvée' });

        const linesRes = await pool.query(`
            SELECT lr.*, a.designation
            FROM ligne_reception lr
            LEFT JOIN article a ON lr.codart = a.codart
            WHERE lr.id_reception = $1
        `, [id]);

        res.json({ reception: recRes.rows[0], lines: linesRes.rows });
    } catch (error) {
        logger.error('Erreur détail réception', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get delivery progress for a specific commande
 * Returns quantitative and monetary tracking per article
 */
exports.getDeliveryProgressByCommande = async (req, res) => {
    const { id_commande } = req.params;
    try {
        const progressRes = await pool.query(`
            SELECT
                ac.codart,
                a.designation,
                ac.quantite as quantite_commandee,
                COALESCE(SUM(lr.quantite), 0) as quantite_recue,
                (ac.quantite - COALESCE(SUM(lr.quantite), 0)) as quantite_restante,
                ROUND((COALESCE(SUM(lr.quantite), 0) / ac.quantite) * 100, 2) as pourcentage_livraison,
                amb.prix as prix_commande,
                COALESCE(SUM(lr.quantite * lr.prix_unitaire), 0) as montant_recu,
                (ac.quantite * amb.prix) - COALESCE(SUM(lr.quantite * lr.prix_unitaire), 0) as montant_restant
            FROM artcommande ac
            LEFT JOIN ligne_reception lr ON lr.codart = ac.codart
                AND lr.id_reception IN (
                    SELECT r.id FROM reception r WHERE r.id_commande = ac.numcommande
                )
            LEFT JOIN article a ON ac.codart = a.codart
            LEFT JOIN article_marche_bcm amb ON amb.id_marche = ac.marche_id AND amb.codart = ac.codart
            WHERE ac.numcommande = $1::integer
            GROUP BY ac.codart, ac.quantite, amb.prix, a.designation
            ORDER BY ac.codart
        `, [id_commande]);

        // Calculate totals
        const totals = progressRes.rows.reduce((acc, row) => ({
            quantite_commandee_total: acc.quantite_commandee_total + parseFloat(row.quantite_commandee),
            quantite_recue_total: acc.quantite_recue_total + parseFloat(row.quantite_recue),
            montant_commande_total: acc.montant_commande_total + (parseFloat(row.quantite_commandee) * parseFloat(row.prix_commande)),
            montant_recu_total: acc.montant_recu_total + parseFloat(row.montant_recu)
        }), {
            quantite_commandee_total: 0,
            quantite_recue_total: 0,
            montant_commande_total: 0,
            montant_recu_total: 0
        });

        totals.quantite_restante_total = totals.quantite_commandee_total - totals.quantite_recue_total;
        totals.montant_restant_total = totals.montant_commande_total - totals.montant_recu_total;
        totals.pourcentage_livraison_global = totals.quantite_commandee_total > 0 ?
            Math.round((totals.quantite_recue_total / totals.quantite_commandee_total) * 100 * 100) / 100 : 0;

        res.json({
            commande_id: id_commande,
            articles: progressRes.rows,
            totals
        });
    } catch (error) {
        logger.error('Erreur récupération progrès livraison commande', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get delivery progress by lot
 * Returns tracking per beneficiary and article within the lot
 */
exports.getDeliveryProgressByLot = async (req, res) => {
    const { id_lot } = req.params;
    try {
        const progressRes = await pool.query(`
            SELECT
                lab.id_beneficiaire,
                b.beneficiaire as nom_beneficiaire,
                ac.codart,
                a.designation,
                lab.qte_affectee as quantite_allouee,
                COALESCE(SUM(lr.quantite), 0) as quantite_recue,
                (lab.qte_affectee - COALESCE(SUM(lr.quantite), 0)) as quantite_restante,
                ROUND((COALESCE(SUM(lr.quantite), 0) / lab.qte_affectee) * 100, 2) as pourcentage_livraison,
                amb.prix as prix_unitaire,
                COALESCE(SUM(lr.quantite * lr.prix_unitaire), 0) as montant_recu,
                (lab.qte_affectee * amb.prix) - COALESCE(SUM(lr.quantite * lr.prix_unitaire), 0) as montant_restant
            FROM lot_article_benef lab
            JOIN lot_article la ON lab.id_lot_article = la.id_lot_article
            JOIN article_marche_bcm amb ON la.id_m_bc = amb.id_m_bc
            LEFT JOIN artcommande ac ON ac.id_lot_article_benef = lab.id_lot_article_benef
            LEFT JOIN ligne_reception lr ON lr.codart = amb.codart
                AND lr.id_lot_article_benef = lab.id_lot_article_benef
            LEFT JOIN beneficiaire b ON lab.id_beneficiaire = b.codbeni
            LEFT JOIN article a ON amb.codart = a.codart
            WHERE la.id_lot = $1
            GROUP BY lab.id_lot_article_benef, lab.id_beneficiaire, b.beneficiaire, ac.codart, a.designation, lab.qte_affectee, amb.prix
            ORDER BY lab.id_beneficiaire, ac.codart
        `, [id_lot]);

        // Group by beneficiary
        const beneficiaries = {};
        progressRes.rows.forEach(row => {
            if (!beneficiaries[row.id_beneficiaire]) {
                beneficiaries[row.id_beneficiaire] = {
                    id_beneficiaire: row.id_beneficiaire,
                    nom_beneficiaire: row.nom_beneficiaire,
                    articles: [],
                    totals: {
                        quantite_allouee_total: 0,
                        quantite_recue_total: 0,
                        montant_alloue_total: 0,
                        montant_recu_total: 0
                    }
                };
            }
            beneficiaries[row.id_beneficiaire].articles.push({
                codart: row.codart,
                designation: row.designation,
                quantite_allouee: row.quantite_allouee,
                quantite_recue: row.quantite_recue,
                quantite_restante: row.quantite_restante,
                pourcentage_livraison: row.pourcentage_livraison,
                prix_unitaire: row.prix_unitaire,
                montant_recu: row.montant_recu,
                montant_restant: row.montant_restant
            });
            beneficiaries[row.id_beneficiaire].totals.quantite_allouee_total += parseFloat(row.quantite_allouee);
            beneficiaries[row.id_beneficiaire].totals.quantite_recue_total += parseFloat(row.quantite_recue);
            beneficiaries[row.id_beneficiaire].totals.montant_alloue_total += parseFloat(row.quantite_allouee) * parseFloat(row.prix_unitaire);
            beneficiaries[row.id_beneficiaire].totals.montant_recu_total += parseFloat(row.montant_recu);
        });

        // Calculate remaining totals
        Object.values(beneficiaries).forEach(benef => {
            benef.totals.quantite_restante_total = benef.totals.quantite_allouee_total - benef.totals.quantite_recue_total;
            benef.totals.montant_restant_total = benef.totals.montant_alloue_total - benef.totals.montant_recu_total;
            benef.totals.pourcentage_livraison_global = benef.totals.quantite_allouee_total > 0 ?
                Math.round((benef.totals.quantite_recue_total / benef.totals.quantite_allouee_total) * 100 * 100) / 100 : 0;
        });

        res.json({
            lot_id: id_lot,
            beneficiaries: Object.values(beneficiaries)
        });
    } catch (error) {
        logger.error('Erreur récupération progrès livraison lot', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get delivery progress by beneficiary
 * Returns tracking for all lots and articles for the beneficiary
 */
exports.getDeliveryProgressByBeneficiary = async (req, res) => {
    const { id_beneficiaire } = req.params;
    try {
        const progressRes = await pool.query(`
            SELECT
                la.id_lot,
                l.nom_lot,
                amb.codart,
                a.designation,
                lab.qte_affectee as quantite_allouee,
                COALESCE(SUM(lr.quantite), 0) as quantite_recue,
                (lab.qte_affectee - COALESCE(SUM(lr.quantite), 0)) as quantite_restante,
                ROUND((COALESCE(SUM(lr.quantite), 0) / lab.qte_affectee) * 100, 2) as pourcentage_livraison,
                amb.prix as prix_unitaire,
                COALESCE(SUM(lr.quantite * lr.prix_unitaire), 0) as montant_recu,
                (lab.qte_affectee * amb.prix) - COALESCE(SUM(lr.quantite * lr.prix_unitaire), 0) as montant_restant
            FROM lot_article_benef lab
            JOIN lot_article la ON lab.id_lot_article = la.id_lot_article
            JOIN lot l ON la.id_lot = l.id_lot
            JOIN article_marche_bcm amb ON la.id_m_bc = amb.id_m_bc
            LEFT JOIN ligne_reception lr ON lr.codart = amb.codart
                AND lr.id_lot_article_benef = lab.id_lot_article_benef
            LEFT JOIN article a ON amb.codart = a.codart
            WHERE lab.id_beneficiaire = $1
            GROUP BY la.id_lot, l.nom_lot, amb.codart, a.designation, lab.qte_affectee, amb.prix, lab.id_lot_article_benef
            ORDER BY la.id_lot, amb.codart
        `, [id_beneficiaire]);

        // Group by lot
        const lots = {};
        progressRes.rows.forEach(row => {
            if (!lots[row.id_lot]) {
                lots[row.id_lot] = {
                    id_lot: row.id_lot,
                    nom_lot: row.nom_lot,
                    articles: [],
                    totals: {
                        quantite_allouee_total: 0,
                        quantite_recue_total: 0,
                        montant_alloue_total: 0,
                        montant_recu_total: 0
                    }
                };
            }
            lots[row.id_lot].articles.push({
                codart: row.codart,
                designation: row.designation,
                quantite_allouee: row.quantite_allouee,
                quantite_recue: row.quantite_recue,
                quantite_restante: row.quantite_restante,
                pourcentage_livraison: row.pourcentage_livraison,
                prix_unitaire: row.prix_unitaire,
                montant_recu: row.montant_recu,
                montant_restant: row.montant_restant
            });
            lots[row.id_lot].totals.quantite_allouee_total += parseFloat(row.quantite_allouee);
            lots[row.id_lot].totals.quantite_recue_total += parseFloat(row.quantite_recue);
            lots[row.id_lot].totals.montant_alloue_total += parseFloat(row.quantite_allouee) * parseFloat(row.prix_unitaire);
            lots[row.id_lot].totals.montant_recu_total += parseFloat(row.montant_recu);
        });

        // Calculate remaining totals
        Object.values(lots).forEach(lot => {
            lot.totals.quantite_restante_total = lot.totals.quantite_allouee_total - lot.totals.quantite_recue_total;
            lot.totals.montant_restant_total = lot.totals.montant_alloue_total - lot.totals.montant_recu_total;
            lot.totals.pourcentage_livraison_global = lot.totals.quantite_allouee_total > 0 ?
                Math.round((lot.totals.quantite_recue_total / lot.totals.quantite_allouee_total) * 100 * 100) / 100 : 0;
        });

        res.json({
            beneficiaire_id: id_beneficiaire,
            lots: Object.values(lots)
        });
    } catch (error) {
        logger.error('Erreur récupération progrès livraison bénéficiaire', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get comprehensive delivery report
 * Returns overall delivery status across all markets, lots, and beneficiaries
 */
exports.getDeliveryReport = async (req, res) => {
    try {
        const reportRes = await pool.query(`
            SELECT
                mu.id as id_marche,
                mu.reference as ref_marche,
                l.id_lot,
                l.nom_lot,
                b.codbeni as id_beneficiaire,
                b.beneficiaire as nom_beneficiaire,
                amb.codart,
                a.designation,
                lab.qte_affectee as quantite_allouee,
                COALESCE(SUM(lr.quantite), 0) as quantite_recue,
                ROUND((COALESCE(SUM(lr.quantite), 0) / lab.qte_affectee) * 100, 2) as pourcentage_livraison,
                amb.prix as prix_unitaire,
                COALESCE(SUM(lr.quantite * lr.prix_unitaire), 0) as montant_recu
            FROM marche_unified mu
            JOIN lot l ON l.id_marche = mu.id
            JOIN lot_article la ON la.id_lot = l.id_lot
            JOIN lot_article_benef lab ON lab.id_lot_article = la.id_lot_article
            JOIN article_marche_bcm amb ON la.id_m_bc = amb.id_m_bc
            JOIN beneficiaire b ON lab.id_beneficiaire = b.codbeni
            JOIN article a ON amb.codart = a.codart
            LEFT JOIN ligne_reception lr ON lr.codart = amb.codart
                AND lr.id_lot_article_benef = lab.id_lot_article_benef
            GROUP BY mu.id, mu.reference, l.id_lot, l.nom_lot, b.codbeni, b.beneficiaire, amb.codart, a.designation, lab.qte_affectee, amb.prix
            ORDER BY mu.id, l.id_lot, b.codbeni, amb.codart
        `);

        // Structure the report hierarchically
        const report = {};
        reportRes.rows.forEach(row => {
            if (!report[row.id_marche]) {
                report[row.id_marche] = {
                    id_marche: row.id_marche,
                    ref_marche: row.ref_marche,
                    lots: {}
                };
            }
            if (!report[row.id_marche].lots[row.id_lot]) {
                report[row.id_marche].lots[row.id_lot] = {
                    id_lot: row.id_lot,
                    nom_lot: row.nom_lot,
                    beneficiaries: {}
                };
            }
            if (!report[row.id_marche].lots[row.id_lot].beneficiaries[row.id_beneficiaire]) {
                report[row.id_marche].lots[row.id_lot].beneficiaries[row.id_beneficiaire] = {
                    id_beneficiaire: row.id_beneficiaire,
                    nom_beneficiaire: row.nom_beneficiaire,
                    articles: []
                };
            }
            report[row.id_marche].lots[row.id_lot].beneficiaries[row.id_beneficiaire].articles.push({
                codart: row.codart,
                designation: row.designation,
                quantite_allouee: row.quantite_allouee,
                quantite_recue: row.quantite_recue,
                pourcentage_livraison: row.pourcentage_livraison,
                prix_unitaire: row.prix_unitaire,
                montant_recu: row.montant_recu
            });
        });

        res.json(report);
    } catch (error) {
        logger.error('Erreur récupération rapport livraison', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};
