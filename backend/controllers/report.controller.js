const pool = require('../config/db');
const logger = require('../services/logger.service');

/**
 * Get aggregated report data for a specific marche
 */
exports.getMarcheExecutionReport = async (req, res) => {
    const { id } = req.params; // id_marche
    try {
        // 1. Agréger les quantités allouées par article depuis les lots
        const allocatedQuery = `
            SELECT 
                lal.codart,
                a.designation,
                SUM(lab.quantite_benef) as total_qte_allouee,
                AVG(lal.prix_unitaire) as prix_unitaire_moyen
            FROM marche_unified m
            JOIN lot l ON m.id = l.id_marche
            JOIN ligne_article_lot lal ON l.id_lot = lal.id_lot
            JOIN ligne_article_beneficiaire lab ON lal.id_ligne = lab.id_ligne
            JOIN article a ON lal.codart = a.codart
            WHERE m.id = $1
            GROUP BY lal.codart, a.designation;
        `;
        const { rows: allocatedData } = await pool.query(allocatedQuery, [id]);

        // 2. Agréger les quantités commandées depuis les bons de commande
        const orderedQuery = `
            SELECT 
                ac.codart,
                SUM(ac.quantite) as total_qte_commandee
            FROM art_boncde ac
            JOIN boncde bc ON ac.numbon = bc.numbon
            WHERE bc.id_marche = $1
            GROUP BY ac.codart;
        `;
        const { rows: orderedData } = await pool.query(orderedQuery, [id]);

        // 3. Combiner les données
        const report = allocatedData.map(item => {
            const orderedItem = orderedData.find(o => o.codart === item.codart);
            const total_qte_commandee = orderedItem ? parseFloat(orderedItem.total_qte_commandee) : 0;
            const total_qte_allouee = parseFloat(item.total_qte_allouee);

            return {
                ...item,
                total_qte_commandee,
                reste_a_commander: total_qte_allouee - total_qte_commandee,
                taux_commande: total_qte_allouee > 0 ? (total_qte_commandee / total_qte_allouee) * 100 : 0,
            };
        });

        res.status(200).json({ report });

    } catch (error) {
        logger.error(`Erreur lors de la génération du rapport d'exécution pour le marché ${id}`, { error: error.message, stack: error.stack });
        res.status(500).json({ error: 'Erreur serveur.' });
    }
};