const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/auth.middleware');

// router.use(verifyToken); // Sécurité temporairement désactivée pour le développement

// Middleware de développement pour simuler un utilisateur
router.use((req, res, next) => {
    req.user = { id: 1, login: 'dev_user' }; // Simule un utilisateur avec ID 1
    next();
});

// Get all notifications for current user
router.get('/', async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await pool.query(`
            SELECT * FROM notifications 
            WHERE user_id = $1 
            ORDER BY is_read ASC, created_at DESC 
            LIMIT 50`, [userId]);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des notifications' });
    }
});

// Get unread notification count
router.get('/unread-count', async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await pool.query(`
            SELECT COUNT(*) as count FROM notifications 
            WHERE user_id = $1 AND is_read = FALSE`, [userId]);
        res.json({ count: parseInt(result.rows[0].count) });
    } catch (error) {
        console.error('Error fetching unread count:', error);
        res.status(500).json({ error: 'Erreur lors du comptage des notifications' });
    }
});

// Mark notification as read
router.patch('/:id/read', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const result = await pool.query(`
            UPDATE notifications 
            SET is_read = TRUE 
            WHERE id = $1 AND user_id = $2 
            RETURNING *`, [id, userId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Notification non trouvée' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error marking notification as read:', error);
        res.status(500).json({ error: 'Erreur lors de la mise à jour de la notification' });
    }
});

// Mark all notifications as read
router.patch('/read-all', async (req, res) => {
    try {
        const userId = req.user.id;
        await pool.query(`
            UPDATE notifications 
            SET is_read = TRUE 
            WHERE user_id = $1 AND is_read = FALSE`, [userId]);
        res.json({ message: 'Toutes les notifications ont été marquées comme lues' });
    } catch (error) {
        console.error('Error marking all as read:', error);
        res.status(500).json({ error: 'Erreur lors de la mise à jour des notifications' });
    }
});

// Create notification (internal use)
router.post('/', async (req, res) => {
    try {
        const { user_id, type, entity_type, entity_id, message } = req.body;
        const result = await pool.query(`
            INSERT INTO notifications (user_id, type, entity_type, entity_id, message) 
            VALUES ($1, $2, $3, $4, $5) 
            RETURNING *`, [user_id, type, entity_type, entity_id, message]);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating notification:', error);
        res.status(500).json({ error: 'Erreur lors de la création de la notification' });
    }
});

module.exports = router;
