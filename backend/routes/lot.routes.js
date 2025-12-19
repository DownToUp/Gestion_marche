const express = require('express');
const router = express.Router();
const lotController = require('../controllers/lot.controller');

// Get all available articles for lot composition
router.get('/available-articles', lotController.getAvailableArticles);

// Get all available beneficiaries for article allocation
router.get('/available-beneficiaries', lotController.getAvailableBeneficiaries);

// Get all existing lots
router.get('/', lotController.getAllLots);

// Get lots by marché
router.get('/marche/:id_marche', lotController.getLotsByMarche);

// Create a new lot
router.post('/', lotController.createLot);

// Copy an existing lot to create a new one
router.post('/copy/:sourceLotId', lotController.copyLot);

// Get articles of a lot
router.get('/:id/articles', lotController.getLotArticles);

// Save articles of a lot
router.post('/:id/articles', lotController.saveLotArticles);

// Get beneficiaries allocated to a lot (lot-level allocations)
router.get('/:id/beneficiaries', lotController.getLotBeneficiaries);

// Save/Update beneficiaries for a lot (lot-level allocations)
router.post('/:id/beneficiaries', lotController.saveLotBeneficiaries);

module.exports = router;