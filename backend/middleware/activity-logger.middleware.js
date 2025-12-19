const pool = require('../config/db');

/**
 * Log activity to activity_logs table
 */
async function logActivity(userId, userLogin, actionType, entityType, entityId, details, ipAddress, userAgent) {
    try {
        await pool.query(
            `INSERT INTO activity_logs (user_id, user_login, action_type, entity_type, entity_id, details, ip_address, user_agent) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [userId, userLogin, actionType, entityType, entityId, details, ipAddress, userAgent]
        );
    } catch (error) {
        console.error('Error logging activity:', error);
    }
}

/**
 * Middleware to automatically log CRUD activities
 */
function activityLoggerMiddleware(entityType) {
    return async (req, res, next) => {
        // Store original send function
        const originalSend = res.send;

        // Override send function
        res.send = function (data) {
            // Only log for successful operations
            if (res.statusCode >= 200 && res.statusCode < 300) {
                const userId = req.user?.id;
                const userLogin = req.user?.login;
                const ipAddress = req.ip || req.connection.remoteAddress;
                const userAgent = req.get('user-agent');

                if (userId && userLogin) {
                    let actionType = 'view';
                    let entityId = null;
                    let details = '';

                    // Determine operation type
                    if (req.method === 'POST') {
                        actionType = 'create';
                        details = `Création de ${entityType}`;
                    } else if (req.method === 'PUT' || req.method === 'PATCH') {
                        actionType = 'update';
                        details = `Modification de ${entityType}`;
                    } else if (req.method === 'DELETE') {
                        actionType = 'delete';
                        details = `Suppression de ${entityType}`;
                    } else if (req.method === 'GET') {
                        actionType = 'view';
                        details = `Consultation de ${entityType}`;
                    }

                    // Extract entity ID
                    if (req.params.id) {
                        entityId = req.params.id;
                    }

                    // Log activity asynchronously
                    logActivity(userId, userLogin, actionType, entityType, entityId, details, ipAddress, userAgent)
                        .catch(err => console.error('Failed to log activity:', err));
                }
            }

            // Call original send
            originalSend.call(this, data);
        };

        next();
    };
}

module.exports = {
    logActivity,
    activityLoggerMiddleware
};
