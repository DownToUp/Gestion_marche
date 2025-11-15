const express = require('express');
const router = express.Router();
const { pool } = require('../db'); // Assurez-vous que db.js exporte pool
const { protect } = require('../middleware/authMiddleware');
const { notifyAdmin } = require('../utils/notificationUtils');

// GET all lots
router.get('/', protect, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM lots ORDER BY id');
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('❌ Erreur récupération lots:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

// POST a new lot
router.post('/', protect, async (req, res) => {
  const { emplacement, codetype } = req.body;
  if (!emplacement) {
    return res.status(400).json({ success: false, message: 'L\'emplacement du lot est requis.' });
  }
  try {
    const result = await pool.query(
      'INSERT INTO lots (emplacement, codetype) VALUES ($1, $2) RETURNING *',
      [emplacement, codetype]
    );
    const newLot = result.rows[0];

    // --- AJOUT DE LA NOTIFICATION ---
    const message = `${req.user.nom_complet} a ajouté le lot : ${newLot.emplacement}`;
    await notifyAdmin(req, message, 'success');


    res.status(201).json({ success: true, data: newLot });
  } catch (error) {
    console.error('❌ Erreur création lot:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la création du lot.', error: error.message });
  }
});

// PUT (update) a lot
router.put('/:id', protect, async (req, res) => {
  const { id } = req.params;
  const { emplacement, codetype } = req.body;
  if (!emplacement) {
    return res.status(400).json({ success: false, message: 'L\'emplacement du lot est requis.' });
  }
  try {
    const result = await pool.query(
      'UPDATE lots SET emplacement = $1, codetype = $2 WHERE id = $3 RETURNING *',
      [emplacement, codetype, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Lot non trouvé.' });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(`❌ Erreur modification lot ${id}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur.', error: error.message });
  }
});

// DELETE a lot
router.delete('/:id', protect, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM lots WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Lot non trouvé.' });
    }
    res.json({ success: true, message: 'Lot supprimé avec succès.' });
  } catch (error) {
    console.error(`❌ Erreur suppression lot ${id}:`, error);
    if (error.code === '23503') { // Violation de clé étrangère
      return res.status(400).json({ success: false, message: 'Impossible de supprimer ce lot, car il est utilisé ailleurs.' });
    }
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

module.exports = router;