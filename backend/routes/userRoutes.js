const express = require('express');
const router = express.Router();
const usersController = require('../controllers/userController');
const { protect, can } = require('../middleware/authMiddleware');
const { ACTIONS, RESOURCES } = require('../config/permissionsMap');

// --- Routes Publiques ---
// Route de connexion
router.post('/login', usersController.login);

// --- Route pour récupérer le profil de l'utilisateur connecté ---
// GET /api/users/profile : Renvoie les informations de l'utilisateur authentifié
// Cette route est essentielle pour que le frontend puisse valider la session.
router.get('/profile', protect, usersController.getProfile);


// --- Routes Protégées ---
// Routes d'administration des utilisateurs (Protégées par JWT et Rôle)
// GET /api/users : Lister les utilisateurs (Admin/Superviseur)
// POST /api/users : Créer un utilisateur (Admin seulement)
router.route('/')
    .get(protect, can(ACTIONS.READ, RESOURCES.UTILISATEURS), usersController.index)
    .post(protect, can(ACTIONS.CREATE, RESOURCES.UTILISATEURS), usersController.store);

// PUT /api/users/:id : Modifier l'utilisateur (Admin/Superviseur)
// DELETE /api/users/:id : Supprimer l'utilisateur (Admin seulement)
router.route('/:id')
    .put(protect, can(ACTIONS.UPDATE, RESOURCES.UTILISATEURS), usersController.update)
    .delete(protect, can(ACTIONS.DELETE, RESOURCES.UTILISATEURS), usersController.destroy);

module.exports = router;
