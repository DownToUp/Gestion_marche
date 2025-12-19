const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

// Protect all routes in this router
// router.use(verifyToken); // Sécurité temporairement désactivée

// Middleware de développement pour simuler un utilisateur
router.use((req, res, next) => {
    req.user = { id: 1, login: 'dev_user' }; // Simule un utilisateur avec ID 1
    next();
});

// Get all users (Admin only)
router.get('/', /* isAdmin, */ userController.getAllUsers); // Sécurité temporairement désactivée

// Get current user info
router.get('/me', userController.getCurrentUser);

// Get user profile
router.get('/profile', userController.getProfile);

// Update user profile (nom_complet, email)
router.put('/profile', userController.updateProfile);

// Update user password
router.put('/password', userController.updatePassword);

// Upload avatar
router.post('/avatar', upload.single('avatar'), userController.uploadAvatar);

module.exports = router;