const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const logger = require('../services/logger.service');
const authMiddleware = require('../middleware/auth.middleware');

// GET /reporting - detailed reporting data
router.get('/', /* authMiddleware.verifyToken, */ async (req, res) => { // Sécurité temporairement désactivée
  try {
    // Example: aggregate per market, supplier, and status
    const { rows } = await pool.query(`
      SELECT 
        m.id as id_marche,
        m.reference,
        m.objet,
        m.montant,
        m.fournisseur AS fournisseur_nom,
        COUNT(DISTINCT ad.codart) AS nb_articles,
        COALESCE(SUM(ad.quantite_totale),0) AS qte_totale,
        COALESCE(SUM(ad.quantite_commandee),0) AS qte_commandee,
        CASE 
          WHEN COALESCE(SUM(ad.quantite_totale),0) > 0 
          THEN ROUND((COALESCE(SUM(ad.quantite_commandee),0) / SUM(ad.quantite_totale) * 100)::numeric,2)
          ELSE 0
        END AS pourcentage_avancement,
        CASE 
          WHEN COALESCE(SUM(ad.quantite_commandee),0) = 0 THEN 'Non démarré'
          WHEN COALESCE(SUM(ad.quantite_commandee),0) >= SUM(ad.quantite_totale) THEN 'Terminé'
          ELSE 'En cours'
        END AS etat
      FROM marche_unified m
      LEFT JOIN art_document ad ON m.id = ad.doc_id
      GROUP BY m.id, m.reference, m.objet, m.montant, m.fournisseur
      ORDER BY m.id DESC;
    `);
    res.status(200).json(rows);
  } catch (error) {
    logger.error('Erreur lors de la récupération du reporting', { error: error.message });
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
