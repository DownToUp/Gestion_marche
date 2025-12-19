const express = require('express');
const router = express.Router();
const articleController = require('../controllers/article.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { activityLoggerMiddleware } = require('../middleware/activity-logger.middleware');

// router.use(verifyToken); // Sécurité temporairement désactivée

// GET /articles - Get all
router.get('/', articleController.getAllArticles);

// GET /articles/:id - Get by ID
router.get('/:id', articleController.getArticleById);

// POST /articles - Create
router.post('/', activityLoggerMiddleware('article'), articleController.createArticle);

// PUT /articles/:id - Update
router.put('/:id', activityLoggerMiddleware('article'), articleController.updateArticle);

// DELETE /articles/:id - Delete
router.delete('/:id', activityLoggerMiddleware('article'), articleController.deleteArticle);

// GET /articles/export/excel - Export Excel
router.get('/export/excel', articleController.exportToExcel);

// GET /articles/export/pdf - Export PDF
router.get('/export/pdf', articleController.exportToPDF);

module.exports = router;