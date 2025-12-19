const pool = require('../config/db');
const logger = require('../services/logger.service');

/**
 * Créer une commande (Ordre de Livraison) pour un marché, lot et bénéficiaire
 * Body: { id_marche, id_lot, id_beneficiaire, reference, date_commande, observation, articles }
 * articles: [{ codart, quantite, id_lot_article_benef? }]
 */
exports.createCommande = async (req, res) => {
    const { id_marche, id_lot, id_beneficiaire, reference, date_commande, observation, articles } = req.body;

    if (!id_marche || !id_lot || !id_beneficiaire || !reference || !date_commande || !articles || articles.length === 0) {
        return res.status(400).json({ error: 'Champs obligatoires manquants (id_marche, id_lot, id_beneficiaire, reference, date_commande, articles).' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Vérifier que le lot appartient au marché
        const lotCheck = await client.query('SELECT id_lot, id_marche FROM lot WHERE id_lot = $1 AND id_marche = $2', [id_lot, id_marche]);
        if (lotCheck.rows.length === 0) {
            throw new Error('Lot non trouvé ou n\'appartient pas à ce marché');
        }

        // 2. Vérifier que le bénéficiaire existe
        const benefCheck = await client.query('SELECT codbeni FROM beneficiaire WHERE codbeni = $1', [id_beneficiaire]);
        if (benefCheck.rows.length === 0) {
            throw new Error('Bénéficiaire non trouvé');
        }

        // 3. Calculate total amount from articles and validate prices exist
        let montantTotal = 0;
        for (const art of articles) {
            const priceRes = await client.query(`
                SELECT prix FROM article_marche_bcm
                WHERE id_marche = $1 AND codart = $2
                LIMIT 1
            `, [id_marche, art.codart]);

            if (priceRes.rows.length === 0) {
                throw new Error(`Prix non trouvé pour l'article ${art.codart} dans ce marché`);
            }

            const prixUnitaire = parseFloat(priceRes.rows[0].prix);
            if (prixUnitaire <= 0) {
                throw new Error(`Prix invalide pour l'article ${art.codart}`);
            }

            montantTotal += parseFloat(art.quantite) * prixUnitaire;
        }

        // 4. Create Commande avec lot et bénéficiaire
        const cdeRes = await client.query(`
            INSERT INTO commande (id_marche, id_lot, id_beneficiaire, reference, datcommande, observation, montant_total, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING numcommande
        `, [id_marche, id_lot, id_beneficiaire, reference, date_commande, observation || null, montantTotal, 'en_cours']);

        const numcommande = cdeRes.rows[0].numcommande;

        // 5. Insert Articles avec vérification des quantités disponibles
        for (const art of articles) {
            // Vérifier que l'article est disponible pour ce bénéficiaire dans ce lot
            if (art.id_lot_article_benef) {
                const qteCheck = await client.query(`
                    SELECT lab.qte_affectee, 
                           COALESCE(SUM(ac.quantite), 0) as qte_deja_commandee
                    FROM lot_article_benef lab
                    LEFT JOIN artcommande ac ON ac.id_lot_article_benef = lab.id_lot_article_benef
                    WHERE lab.id_lot_article_benef = $1
                    GROUP BY lab.qte_affectee
                `, [art.id_lot_article_benef]);

                if (qteCheck.rows.length > 0) {
                    const qteDisponible = parseFloat(qteCheck.rows[0].qte_affectee) - parseFloat(qteCheck.rows[0].qte_deja_commandee);
                    if (art.quantite > qteDisponible) {
                        throw new Error(`Quantité demandée (${art.quantite}) dépasse la quantité disponible (${qteDisponible}) pour cet article`);
                    }
                }
            }

            await client.query(`
                INSERT INTO artcommande (numcommande, codart, quantite, marche_id, id_lot_article_benef)
                VALUES ($1, $2, $3, $4, $5)
            `, [numcommande, art.codart, art.quantite, id_marche, art.id_lot_article_benef || null]);
        }

        await client.query('COMMIT');
        logger.info(`Commande ${numcommande} créée pour marché ${id_marche}, lot ${id_lot}, bénéficiaire ${id_beneficiaire}`);
        res.status(201).json({ message: 'Commande créée', numcommande });

    } catch (error) {
        await client.query('ROLLBACK');
        logger.error('Erreur création commande', error);
        res.status(500).json({ error: 'Erreur serveur: ' + error.message });
    } finally {
        client.release();
    }
};

/**
 * Get commandes of a marche
 */
exports.getCommandesByMarche = async (req, res) => {
    const { id_marche } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT c.*, 
            (SELECT COUNT(*) FROM artcommande ac WHERE ac.numcommande = c.numcommande) as nb_articles
            FROM commande c
            WHERE c.id_marche = $1
            ORDER BY c.datcommande DESC
        `, [id_marche]);
        res.json(rows);
    } catch (error) {
        logger.error('Erreur récupération commandes', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get details of a commande
 */
exports.getCommandeById = async (req, res) => {
    const { id } = req.params; // numcommande
    try {
        const cdeRes = await pool.query('SELECT * FROM commande WHERE numcommande = $1', [id]);
        if (cdeRes.rows.length === 0) return res.status(404).json({ error: 'Commande non trouvée' });

        const artRes = await pool.query(`
            SELECT ac.*, a.designation, a.unite as nom_unite, amb.prix as prix_unitaire
            FROM artcommande ac
            LEFT JOIN article a ON ac.codart = a.codart
            JOIN commande c ON ac.numcommande = c.numcommande
            LEFT JOIN article_marche_bcm amb ON amb.id_marche = c.id_marche AND amb.codart = ac.codart
            WHERE ac.numcommande = $1
        `, [id]);

        res.json({ commande: cdeRes.rows[0], articles: artRes.rows });
    } catch (error) {
        logger.error('Erreur récupération détail commande', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Delete commande
 */
exports.deleteCommande = async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM commande WHERE numcommande = $1', [id]);
        res.status(204).send();
    } catch (error) {
        logger.error('Erreur suppression commande', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get commandes by lot
 */
exports.getCommandesByLot = async (req, res) => {
    const { id_lot } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT c.*, 
                   b.beneficiaire as nom_beneficiaire,
                   l.nom_lot,
                   (SELECT COUNT(*) FROM artcommande ac WHERE ac.numcommande = c.numcommande) as nb_articles
            FROM commande c
            LEFT JOIN beneficiaire b ON c.id_beneficiaire = b.codbeni
            LEFT JOIN lot l ON c.id_lot = l.id_lot
            WHERE c.id_lot = $1
            ORDER BY c.datcommande DESC
        `, [id_lot]);
        res.json(rows);
    } catch (error) {
        logger.error('Erreur récupération commandes par lot', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get commandes by bénéficiaire
 */
exports.getCommandesByBeneficiaire = async (req, res) => {
    const { id_beneficiaire } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT c.*, 
                   l.nom_lot,
                   (SELECT COUNT(*) FROM artcommande ac WHERE ac.numcommande = c.numcommande) as nb_articles
            FROM commande c
            LEFT JOIN lot l ON c.id_lot = l.id_lot
            WHERE c.id_beneficiaire = $1
            ORDER BY c.datcommande DESC
        `, [id_beneficiaire]);
        res.json(rows);
    } catch (error) {
        logger.error('Erreur récupération commandes par bénéficiaire', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get commandes by lot and bénéficiaire
 */
exports.getCommandesByLotAndBeneficiaire = async (req, res) => {
    const { id_lot, id_beneficiaire } = req.params;
    try {
        const { rows } = await pool.query(`
            SELECT c.*,
                   b.beneficiaire as nom_beneficiaire,
                   l.nom_lot,
                   (SELECT COUNT(*) FROM artcommande ac WHERE ac.numcommande = c.numcommande) as nb_articles
            FROM commande c
            LEFT JOIN beneficiaire b ON c.id_beneficiaire = b.codbeni
            LEFT JOIN lot l ON c.id_lot = l.id_lot
            WHERE c.id_lot = $1 AND c.id_beneficiaire = $2
            ORDER BY c.datcommande DESC
        `, [id_lot, id_beneficiaire]);
        res.json(rows);
    } catch (error) {
        logger.error('Erreur récupération commandes par lot et bénéficiaire', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Update commande status
 */
exports.updateCommandeStatus = async (req, res) => {
    const { id } = req.params; // numcommande
    const { status } = req.body;

    if (!status || !['en_cours', 'livre', 'annule'].includes(status)) {
        return res.status(400).json({ error: 'Status invalide. Valeurs acceptées: en_cours, livre, annule' });
    }

    try {
        const result = await pool.query(
            'UPDATE commande SET status = $1 WHERE numcommande = $2 RETURNING *',
            [status, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Commande non trouvée' });
        }

        logger.info(`Status de la commande ${id} mis à jour: ${status}`);
        res.json({ message: 'Status mis à jour', commande: result.rows[0] });
    } catch (error) {
        logger.error('Erreur mise à jour status commande', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

/**
 * Get order tracking information (ordered vs received quantities)
 */
exports.getCommandeTracking = async (req, res) => {
    const { id } = req.params; // numcommande
    try {
        // Get commande details
        const cdeRes = await pool.query('SELECT * FROM commande WHERE numcommande = $1', [id]);
        if (cdeRes.rows.length === 0) return res.status(404).json({ error: 'Commande non trouvée' });

        // Get ordered articles with received quantities
        const trackingRes = await pool.query(`
            SELECT
                ac.codart,
                a.designation,
                ac.quantite as quantite_commandee,
                COALESCE(SUM(lr.quantite), 0) as quantite_recue,
                (ac.quantite - COALESCE(SUM(lr.quantite), 0)) as quantite_restante,
                amb.prix,
                (ac.quantite * amb.prix) as montant_commande,
                (COALESCE(SUM(lr.quantite), 0) * amb.prix) as montant_recu
            FROM artcommande ac
            LEFT JOIN article a ON ac.codart = a.codart
            LEFT JOIN article_marche_bcm amb ON amb.id_marche = ac.marche_id AND amb.codart = ac.codart
            LEFT JOIN ligne_reception lr ON lr.codart = ac.codart
                AND lr.id_reception IN (
                    SELECT r.id FROM reception r WHERE r.id_commande = ac.numcommande
                )
            WHERE ac.numcommande = $1
            GROUP BY ac.codart, a.designation, ac.quantite, amb.prix
        `, [id]);

        res.json({
            commande: cdeRes.rows[0],
            tracking: trackingRes.rows
        });
    } catch (error) {
        logger.error('Erreur récupération suivi commande', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
};
