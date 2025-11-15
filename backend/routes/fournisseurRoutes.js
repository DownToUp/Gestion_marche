const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const fournisseurController = require('../controllers/fournisseurController');

// IMPORTANT: Les routes spécifiques comme /export-excel doivent être déclarées AVANT les routes avec des paramètres comme /:id
router.get('/export-excel', protect, fournisseurController.exportExcel);
router.get('/export-pdf', protect, fournisseurController.exportPdf);

// Routes CRUD de base
router.route('/')
  .get(protect, fournisseurController.getAllFournisseurs)
  .post(protect, fournisseurController.createFournisseur);
  
router.route('/:id')
  .put(protect, fournisseurController.updateFournisseur)
  .delete(protect, fournisseurController.deleteFournisseur);

module.exports = router;