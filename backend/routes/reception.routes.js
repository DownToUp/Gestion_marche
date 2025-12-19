const express = require('express');
const router = express.Router();
const receptionController = require('../controllers/reception.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.get('/marche/:id_marche', /* verifyToken, */ receptionController.getReceptionsByMarche);
router.post('/', /* verifyToken, */ receptionController.createReception);
router.get('/:id', /* verifyToken, */ receptionController.getReceptionDetail);

// Delivery progress tracking routes
router.get('/progress/commande/:id_commande', /* verifyToken, */ receptionController.getDeliveryProgressByCommande);
router.get('/progress/lot/:id_lot', /* verifyToken, */ receptionController.getDeliveryProgressByLot);
router.get('/progress/beneficiaire/:id_beneficiaire', /* verifyToken, */ receptionController.getDeliveryProgressByBeneficiary);
router.get('/report/delivery', /* verifyToken, */ receptionController.getDeliveryReport);

module.exports = router;
