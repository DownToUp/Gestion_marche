const express = require('express');
const router = express.Router();
const permissionController = require('../controllers/permissionController');
const { authenticate, authorize } = require('../middleware/auth');

// Route to get all available permissions (admin only)
router.get('/', authenticate, authorize(['admin']), permissionController.getAllPermissions);

module.exports = router;
