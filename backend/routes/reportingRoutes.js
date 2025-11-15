const express = require('express');
const router = express.Router();
const { pool } = require('../db');
const { protect } = require('../middleware/authMiddleware');

/**
 * @route   GET /api/reporting/activity
 * @desc    Récupérer le journal d'activité (notifications) pour une période donnée
 * @access  Private
 */
router.get('/activity', protect, async (req, res) => {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ success: false, message: 'Les dates de début et de fin sont requises.' });
  }

  try {
    // Ajout de l'heure pour inclure toute la journée de fin
    const endOfDay = `${endDate} 23:59:59`;

    const query = `
      SELECT * FROM notifications
      WHERE created_at >= $1 AND created_at <= $2
      ORDER BY created_at DESC
    `;
    const result = await pool.query(query, [startDate, endOfDay]);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('❌ Erreur récupération du rapport d\'activité:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la récupération du rapport.' });
  }
});

module.exports = router;