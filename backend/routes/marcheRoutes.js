const express = require('express');
const router = express.Router();
// const { protect } = require('../middleware/authMiddleware'); // Temporairement désactivé
const marcheController = require('../controllers/marcheController');

// Routes CRUD de base
router.route('/')
  .get(marcheController.getAllMarches)
  .post(marcheController.createMarche);

router.route('/:id')
  .put(marcheController.updateMarche)
  .delete(marcheController.deleteMarche);

/**
 * @route   POST /api/marches/:id/update-montant
 * @desc    Recalculer et mettre à jour le montant total d'un marché
 * @access  Private
 */
router.post('/:id/update-montant', marcheController.updateMontant);

module.exports = router;