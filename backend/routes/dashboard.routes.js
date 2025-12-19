const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const logger = require('../services/logger.service');
const { verifyToken } = require('../middleware/auth.middleware');

/* ROUTES DASHBOARD */

// GET /dashboard/stats - Statistiques globales
router.get('/stats', /* verifyToken, */ async (req, res) => { // Sécurité temporairement désactivée
    try {
        // 1. Nombre total de marchés
        const totalMarches = await pool.query('SELECT COUNT(*) as total FROM marche_unified');

        // 2. Statistiques par marché (version simplifiée)
        const marchesStats = await pool.query(`
            SELECT 
                m.id as id_marche,
                m.reference,
                m.objet,
                m.montant,
                m.fournisseur as fournisseur_nom,
                COUNT(DISTINCT ad.codart) as nb_articles,
                COALESCE(SUM(ad.quantite_totale), 0) as qte_totale,
                COALESCE(SUM(ad.quantite_commandee), 0) as qte_commandee,
                CASE 
                    WHEN COALESCE(SUM(ad.quantite_totale), 0) > 0 
                    THEN ROUND((COALESCE(SUM(ad.quantite_commandee), 0) / SUM(ad.quantite_totale) * 100)::numeric, 2)
                    ELSE 0
                END as pourcentage_avancement,
                CASE
                    WHEN COALESCE(SUM(ad.quantite_commandee), 0) = 0 THEN 'Non démarré'
                    WHEN COALESCE(SUM(ad.quantite_commandee), 0) >= SUM(ad.quantite_totale) THEN 'Terminé'
                    ELSE 'En cours'
                END as etat
            FROM marche_unified m
            LEFT JOIN art_document ad ON m.id = ad.doc_id
            GROUP BY m.id, m.reference, m.objet, m.montant, m.fournisseur
            ORDER BY m.id DESC
        `);

        // 3. Répartition par état (calcul réel)
        const repartitionEtat = await pool.query(`
            SELECT 
                etat,
                COUNT(*) as nombre
            FROM (
                SELECT 
                    m.id as id_marche,
                    CASE
                        WHEN COALESCE(SUM(ad.quantite_commandee), 0) = 0 THEN 'Non démarré'
                        WHEN COALESCE(SUM(ad.quantite_commandee), 0) >= SUM(ad.quantite_totale) THEN 'Terminé'
                        ELSE 'En cours'
                    END as etat
                FROM marche_unified m
                LEFT JOIN art_document ad ON m.id = ad.doc_id
                GROUP BY m.id
            ) as etats
            GROUP BY etat
        `);

        // 4. Montant total des marchés (calcul réel)
        const montantTotal = await pool.query('SELECT COALESCE(SUM(montant), 0) as total FROM marche_unified');

        // 5. Nombre de commandes
        const totalCommandes = await pool.query('SELECT COUNT(*) as total FROM commande');

        res.json({
            totalMarches: parseInt(totalMarches.rows[0].total),
            totalCommandes: parseInt(totalCommandes.rows[0].total),
            montantTotal: parseFloat(montantTotal.rows[0].total),
            marches: marchesStats.rows,
            repartitionEtat: repartitionEtat.rows
        });

    } catch (err) {
        console.error('❌ Dashboard Error Details:');
        console.error('Message:', err.message);
        console.error('Stack:', err.stack);
        logger.error(`❌ Erreur GET dashboard stats:`, { error: err.message, stack: err.stack });
        res.status(500).json({ error: 'Erreur serveur', details: err.message });
    }
});


module.exports = router;
