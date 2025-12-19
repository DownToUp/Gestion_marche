const express = require('express');
const router = express.Router();
const uniteController = require('../controllers/unite.controller');
const authMiddleware = require('../middleware/auth.middleware');

// router.use(authMiddleware.verifyToken); // Sécurité temporairement désactivée

router.get('/', uniteController.getAllUnites);
router.post('/', uniteController.createUnite);
router.put('/:id', uniteController.updateUnite);
router.delete('/:id', uniteController.deleteUnite);

module.exports = router;
