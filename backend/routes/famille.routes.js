const express = require('express');
const router = express.Router();
const familleController = require('../controllers/famille.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { activityLoggerMiddleware } = require('../middleware/activity-logger.middleware');

// router.use(verifyToken); // Sécurité temporairement désactivée

/* ROUTES CRUD FAMILLE */

// GET /familles - Récupérer toutes les familles
router.get('/', familleController.getAllFamilles);

// POST /familles - Créer une nouvelle famille
router.post('/', activityLoggerMiddleware('famille'), familleController.createFamille);

// PUT /familles/:id - Mettre à jour une famille
router.put('/:id', activityLoggerMiddleware('famille'), familleController.updateFamille);

// DELETE /familles/:id - Supprimer une famille
router.delete('/:id', activityLoggerMiddleware('famille'), familleController.deleteFamille);

// GET /familles/export/excel - Exporter en Excel
router.get('/export/excel', familleController.exportToExcel);

// GET /familles/export/pdf - Exporter en PDF
router.get('/export/pdf', familleController.exportToPDF);

module.exports = router;