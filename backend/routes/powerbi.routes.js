const express = require('express');
const router = express.Router();
const powerbiController = require('../controllers/powerbi.controller');

// Obtenir un token d'accès Power BI
router.get('/token', powerbiController.getAccessToken);

// Obtenir les détails d'un rapport
router.get('/reports/:reportId', powerbiController.getReportDetails);

// Obtenir la liste des rapports
router.get('/reports', powerbiController.getReports);

// Générer un token d'embed
router.post('/embed-token', powerbiController.generateEmbedToken);

module.exports = router;