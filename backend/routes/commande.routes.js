const express = require('express');
const router = express.Router();
const commandeController = require('../controllers/commande.controller');
const { verifyToken } = require('../middleware/auth.middleware');

/* ROUTES COMMANDES */

// Récupérer toutes les commandes (Admin ou global filters? For now global but usually filtered by Marche in frontend)
// Or create a route /api/marches/:id/commandes in marche.routes.js?
// The controller has getCommandesByMarche. 
// Let's keep this generic route or remove it if not used.
router.get('/', /* verifyToken, */ async (req, res) => {
    // Maybe allow filtering by marche_id here
    if (req.query.marche_id) {
        req.params.id_marche = req.query.marche_id;
        return commandeController.getCommandesByMarche(req, res);
    }
    // Fallback to empty or all
    res.json([]);
});

// Créer une commande (avec lot et bénéficiaire)
router.post('/', /* verifyToken, */ commandeController.createCommande);

// Récupérer commandes
router.get('/marche/:id_marche', /* verifyToken, */ commandeController.getCommandesByMarche);
router.get('/lot/:id_lot', /* verifyToken, */ commandeController.getCommandesByLot);
router.get('/beneficiaire/:id_beneficiaire', /* verifyToken, */ commandeController.getCommandesByBeneficiaire);
router.get('/lot/:id_lot/beneficiaire/:id_beneficiaire', /* verifyToken, */ commandeController.getCommandesByLotAndBeneficiaire);
router.get('/:id', /* verifyToken, */ commandeController.getCommandeById);
router.get('/:id/tracking', /* verifyToken, */ commandeController.getCommandeTracking);

// Mettre à jour le status d'une commande
router.put('/:id/status', /* verifyToken, */ commandeController.updateCommandeStatus);

// Supprimer une commande
router.delete('/:id', /* verifyToken, isAdmin, */ commandeController.deleteCommande);

module.exports = router;