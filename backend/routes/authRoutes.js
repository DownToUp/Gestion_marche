const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');

// Routes publiques
router.post('/login', authController.login);
router.post('/register', authenticate, authorize(['admin']), authController.register);

// Routes protégées
router.get('/profile', authenticate, authController.getProfile);
router.put('/profile', authenticate, authController.updateProfile);
router.get('/users', authenticate, authorize(['admin']), authController.getAllUsers);
router.put('/users/:id/permissions', authenticate, authorize(['admin']), authController.updateUserPermissions);

module.exports = router;