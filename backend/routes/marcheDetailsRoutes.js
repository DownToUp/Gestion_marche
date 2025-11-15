const express = require('express');
const router = express.Router();
// const { protect } = require('../middleware/authMiddleware'); // Temporairement désactivé
const marcheDetailsController = require('../controllers/marcheDetailsController');

/**
 * @route   GET /api/marche-details/:numbon
 * @desc    Get all details for a specific market
 * @access  Private
 */
router.get('/:numbon', marcheDetailsController.getDetailsForMarche);

/**
 * @route   POST /api/marche-details
 * @desc    Add an article to a market
 * @access  Private
 */
router.post('/', marcheDetailsController.addArticleToMarche);

/**
 * @route   DELETE /api/marche-details/:id
 * @desc    Remove an article from a market
 * @access  Private
 */
router.delete('/:id_marche_detail', marcheDetailsController.removeArticleFromMarche);

module.exports = router;