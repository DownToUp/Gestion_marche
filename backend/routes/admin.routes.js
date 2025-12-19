const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const authMiddleware = require('../middleware/auth.middleware');
const { Parser } = require('json2csv');

// Get activity logs with filters
router.get('/logs', authMiddleware.verifyToken, async (req, res) => {
    try {
        const { start_date, end_date, user_id, action_type, page = 1, limit = 50 } = req.query;

        let whereClause = [];
        let params = [];
        let paramIndex = 1;

        // Build WHERE clause
        if (start_date) {
            whereClause.push(`created_at >= $${paramIndex++}`);
            params.push(start_date);
        }

        if (end_date) {
            whereClause.push(`created_at <= $${paramIndex++}`);
            params.push(end_date);
        }

        if (user_id) {
            whereClause.push(`user_id = $${paramIndex++}`);
            params.push(user_id);
        }

        if (action_type) {
            whereClause.push(`action_type = $${paramIndex++}`);
            params.push(action_type);
        }

        const whereString = whereClause.length > 0 ? `WHERE ${whereClause.join(' AND ')}` : '';

        // Calculate offset for pagination
        const offset = (page - 1) * limit;
        params.push(limit, offset);

        // Get logs
        const logsQuery = `
      SELECT * FROM activity_logs 
      ${whereString}
      ORDER BY created_at DESC 
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;

        const logsResult = await pool.query(logsQuery, params);

        // Get total count
        const countQuery = `SELECT COUNT(*) FROM activity_logs ${whereString}`;
        const countResult = await pool.query(countQuery, params.slice(0, params.length - 2));

        res.json({
            logs: logsResult.rows,
            total: parseInt(countResult.rows[0].count),
            page: parseInt(page),
            limit: parseInt(limit)
        });
    } catch (error) {
        console.error('Error fetching logs:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des logs' });
    }
});

// Download logs as CSV
router.get('/logs/download', authMiddleware.verifyToken, async (req, res) => {
    try {
        const { start_date, end_date, user_id, action_type } = req.query;

        let whereClause = [];
        let params = [];
        let paramIndex = 1;

        // Build WHERE clause
        if (start_date) {
            whereClause.push(`created_at >= $${paramIndex++}`);
            params.push(start_date);
        }

        if (end_date) {
            whereClause.push(`created_at <= $${paramIndex++}`);
            params.push(end_date);
        }

        if (user_id) {
            whereClause.push(`user_id = $${paramIndex++}`);
            params.push(user_id);
        }

        if (action_type) {
            whereClause.push(`action_type = $${paramIndex++}`);
            params.push(action_type);
        }

        const whereString = whereClause.length > 0 ? `WHERE ${whereClause.join(' AND ')}` : '';

        // Get logs (limit to 10000 for safety)
        const logsQuery = `
      SELECT 
        to_char(created_at, 'YYYY-MM-DD HH24:MI:SS') as date_heure,
        user_login as utilisateur,
        action_type as action,
        entity_type as entite,
        entity_id as id_entite,
        details,
        ip_address as adresse_ip
      FROM activity_logs 
      ${whereString}
      ORDER BY created_at DESC 
      LIMIT 10000
    `;

        const result = await pool.query(logsQuery, params);

        // Convert to CSV
        const fields = ['date_heure', 'utilisateur', 'action', 'entite', 'id_entite', 'details', 'adresse_ip'];
        const opts = { fields };
        const parser = new Parser(opts);
        const csv = parser.parse(result.rows);

        // Set headers for file download
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename=activity_logs_${Date.now()}.csv`);

        // Add BOM for Excel UTF-8 support
        res.write('\uFEFF');
        res.send(csv);

    } catch (error) {
        console.error('Error downloading logs:', error);
        res.status(500).json({ error: 'Erreur lors du téléchargement des logs' });
    }
});

// Get activity statistics
router.get('/stats', authMiddleware.verifyToken, async (req, res) => {
    try {
        // Total actions
        const totalActions = await pool.query('SELECT COUNT(*) FROM activity_logs');

        // Total logins
        const totalLogins = await pool.query(
            'SELECT COUNT(*) FROM activity_logs WHERE action_type = $1',
            ['login']
        );

        // Active users (24h)
        const activeUsers = await pool.query(
            `SELECT COUNT(DISTINCT user_id) FROM activity_logs 
       WHERE created_at >= NOW() - INTERVAL '24 hours'`
        );

        // Actions by type
        const actionsByType = await pool.query(
            `SELECT action_type, COUNT(*) as count 
       FROM activity_logs 
       GROUP BY action_type 
       ORDER BY count DESC`
        );

        res.json({
            total_actions: parseInt(totalActions.rows[0].count),
            total_logins: parseInt(totalLogins.rows[0].count),
            active_users_24h: parseInt(activeUsers.rows[0].count),
            actions_by_type: actionsByType.rows
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des statistiques' });
    }
});

module.exports = router;
