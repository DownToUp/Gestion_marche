const express = require('express');
const router = express.Router();
const fournisseurController = require('../controllers/fournisseur.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { activityLoggerMiddleware } = require('../middleware/activity-logger.middleware');

/*
 * ROUTES CRUD POUR LES FOURNISSEURS
 * Refactorisées pour utiliser un contrôleur.
 */

// GET /fournisseurs - Lister tous les fournisseurs (avec recherche)
router.get('/', /* verifyToken, */ fournisseurController.getAllFournisseurs);

// GET /fournisseurs/:id - Récupérer un fournisseur par son ID
router.get('/:id', /* verifyToken, */ fournisseurController.getFournisseurById);

// POST /fournisseurs - Créer un nouveau fournisseur
router.post('/', /* verifyToken, */ activityLoggerMiddleware('fournisseur'), fournisseurController.createFournisseur);

// PUT /fournisseurs/:id - Mettre à jour un fournisseur
router.put('/:id', /* verifyToken, */ activityLoggerMiddleware('fournisseur'), fournisseurController.updateFournisseur);

// DELETE /fournisseurs/:id - Supprimer un fournisseur
router.delete('/:id', [/* verifyToken, checkPrivilege('admin') */], activityLoggerMiddleware('fournisseur'), fournisseurController.deleteFournisseur);

// GET /fournisseurs/export/excel - Exporter en Excel
router.get('/export/excel', /* verifyToken, */ fournisseurController.exportToExcel);

// GET /fournisseurs/export/pdf - Exporter en PDF
router.get('/export/pdf', /* verifyToken, */ fournisseurController.exportToPDF);

module.exports = router;
