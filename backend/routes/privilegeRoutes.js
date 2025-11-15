const express = require('express');
const router = express.Router();
const { pool } = require('../db');
const { protect, authorize } = require('../middleware/authMiddleware');

/**
 * @desc    Get all privileges
 * @route   GET /api/privileges
 * @access  Private/Admin
 */
router.get('/', protect, authorize(['Admin', 'Superviseur']), async (req, res) => {
    try {
        const result = await pool.query('SELECT id_privilege, nom_privilege FROM PRIVILEGE ORDER BY id_privilege');
        res.json({ success: true, privileges: result.rows });
    } catch (error) {
        console.error('❌ Erreur récupération privilèges:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur.' });
    }
});

module.exports = router;