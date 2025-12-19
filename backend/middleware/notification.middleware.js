const pool = require('../config/db');

/**
 * Creates a notification for a user
 */
async function createNotification(userId, type, entityType, entityId, message) {
    try {
        await pool.query(
            `INSERT INTO notifications (user_id, type, entity_type, entity_id, message) 
       VALUES ($1, $2, $3, $4, $5)`,
            [userId, type, entityType, entityId, message]
        );
    } catch (error) {
        console.error('Error creating notification:', error);
    }
}

/**
 * Middleware to create notifications for CRUD operations
 * This should be placed after the route handler
 */
function createNotificationMiddleware(entityType, getMessageFn) {
    return async (req, res, next) => {
        // Store original send function
        const originalSend = res.send;

        // Override send function
        res.send = function (data) {
            // Only create notification for successful operations
            if (res.statusCode >= 200 && res.statusCode < 300) {
                const userId = req.user?.id;

                if (userId) {
                    let type = 'update';
                    let entityId = null;
                    let message = '';

                    // Determine operation type
                    if (req.method === 'POST') {
                        type = 'create';
                    } else if (req.method === 'PUT' || req.method === 'PATCH') {
                        type = 'update';
                    } else if (req.method === 'DELETE') {
                        type = 'delete';
                    }

                    // Extract entity ID
                    if (req.params.id) {
                        entityId = req.params.id;
                    }

                    // Generate message
                    if (getMessageFn) {
                        try {
                            const parsedData = typeof data === 'string' ? JSON.parse(data) : data;
                            message = getMessageFn(type, parsedData, req);
                        } catch (error) {
                            message = `${type} ${entityType}`;
                        }
                    } else {
                        // Default message
                        const actionMap = {
                            create: 'créé',
                            update: 'modifié',
                            delete: 'supprimé'
                        };
                        message = `${entityType} ${actionMap[type] || type}`;
                    }

                    // Create notification asynchronously
                    createNotification(userId, type, entityType, entityId, message)
                        .catch(err => console.error('Failed to create notification:', err));
                }
            }

            // Call original send
            originalSend.call(this, data);
        };

        next();
    };
}

/**
 * Helper function to broadcast notification to all users
 */
async function notifyAllUsers(type, entityType, entityId, message) {
    try {
        const result = await pool.query('SELECT id_user FROM utilisateur');

        for (const user of result.rows) {
            await createNotification(user.id_user, type, entityType, entityId, message);
        }
    } catch (error) {
        console.error('Error notifying all users:', error);
    }
}

module.exports = {
    createNotification,
    createNotificationMiddleware,
    notifyAllUsers
};
