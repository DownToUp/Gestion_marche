const express = require('express');
const router = express.Router();
const beneficiaireController = require('../controllers/beneficiaire.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { activityLoggerMiddleware } = require('../middleware/activity-logger.middleware');

// router.use(authMiddleware.verifyToken); // Sécurité temporairement désactivée

// GET /beneficiaires - Get all
router.get('/', beneficiaireController.getAllBeneficiaires);

// POST /beneficiaires - Create
router.post('/', activityLoggerMiddleware('beneficiaire'), beneficiaireController.createBeneficiaire);

// PUT /beneficiaires/:id - Update
router.put('/:id', activityLoggerMiddleware('beneficiaire'), beneficiaireController.updateBeneficiaire);

// DELETE /beneficiaires/:id - Delete
router.delete('/:id', activityLoggerMiddleware('beneficiaire'), beneficiaireController.deleteBeneficiaire);

// GET /beneficiaires/export/excel - Export Excel
router.get('/export/excel', beneficiaireController.exportToExcel);

// GET /beneficiaires/export/pdf - Export PDF
router.get('/export/pdf', beneficiaireController.exportToPDF);

module.exports = router;
