const express = require('express');
const router = express.Router();
const marcheController = require('../controllers/marche.controller');
const { verifyToken } = require('../middleware/auth.middleware');

// Routes publiques ou pour utilisateurs connectés (sans rôle admin)
router.get('/', /* verifyToken, */ marcheController.getAllMarches);
router.get('/:id', /* verifyToken, */ marcheController.getMarcheById);
router.get('/:id/articles', /* verifyToken, */ marcheController.getMarcheArticles);
router.get('/:id/available-articles', /* verifyToken, */ marcheController.getAvailableArticlesForMarche);
router.get('/:id/detail', /* verifyToken, */ marcheController.getMarcheFullDetail);
router.get('/:id/report', /* verifyToken, */ marcheController.getMarcheReportData);
router.get('/:id/articles-bcm', marcheController.getMarcheBcmArticles); // Articles from article_marche_bcm
router.get('/:id/lots', require('../controllers/lot.controller').getLotsByMarche); // Lots of a marche
router.get('/:id/lots/:id_lot/beneficiaires', marcheController.getBeneficiairesByLot); // Beneficiaires by lot
router.get('/:id/lots/:id_lot/beneficiaires/:codbeni/articles', marcheController.getArticlesByLotAndBeneficiaire); // Articles by lot and beneficiaire

// Nouvelle route pour la vue hiérarchique détaillée
router.get('/:id/hierarchique', marcheController.getMarcheDetailsHierarchiques); // Vue hiérarchique lots -> articles -> bénéficiaires

// Routes nécessitant des droits d'administration

// Pour créer un marché, on peut décider que seul un admin peut le faire
router.post('/', /* verifyToken, isAdmin, */ marcheController.createMarche);

// Pour ajouter/modifier/supprimer des articles, on peut aussi le restreindre
router.post('/:id/articles', /* verifyToken, isAdmin, */ marcheController.addArticleToMarche);
router.put('/:id/articles/:articleId', /* verifyToken, isAdmin, */ marcheController.updateMarcheArticle);
router.delete('/:id/articles/:articleId', /* verifyToken, isAdmin, */ marcheController.deleteArticleFromMarche);

// Routes pour la gestion des lots et allocations
router.post('/:id/lots/articles', /* verifyToken, isAdmin, */ marcheController.addArticleToLot);
router.post('/:id/lots/articles/allocate', /* verifyToken, isAdmin, */ marcheController.allocateArticleToBeneficiaries);

// La mise à jour et la suppression d'un marché sont des actions critiques -> Admin seulement
router.put('/:id', /* verifyToken, isAdmin, */ marcheController.updateMarche);
router.delete('/:id', /* verifyToken, isAdmin, */ marcheController.deleteMarche);

// --- Nouvelles routes de rapport ---
router.get('/:id/execution-report', require('../controllers/report.controller').getMarcheExecutionReport);

module.exports = router;