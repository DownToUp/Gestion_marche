const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const uniteController = require('../controllers/uniteController');

// Routes pour l'exportation
// IMPORTANT: Ces routes doivent être déclarées AVANT les routes avec des paramètres comme /:id
router.get('/export-excel', protect, uniteController.exportExcel);
router.get('/export-pdf', protect, uniteController.exportPdf);

// Routes CRUD de base
router.route('/')
  .get(protect, uniteController.getAllUnites)
  .post(protect, uniteController.createUnite);
  
router.route('/:id')
  .put(protect, uniteController.updateUnite)
  .delete(protect, uniteController.deleteUnite);

module.exports = router;