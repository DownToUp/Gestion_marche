const express = require('express');
const router = express.Router();
const livraisonController = require('../controllers/livraison.controller');
const { verifyToken } = require('../middleware/auth.middleware');

// Routes pour les fiches de livraison
router.get('/:id_reception/fiche', verifyToken, livraisonController.generateFicheLivraison);
router.get('/:id', verifyToken, livraisonController.getFicheLivraison);

module.exports = router;

