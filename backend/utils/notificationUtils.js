const { pool } = require('../db');
const { createNotification } = require('../services/notificationService');

/**
 * Finds the admin user and sends them a notification.
 * @param {object} req - The request object, containing req.user.
 * @param {string} message - The notification message.
 * @param {'info'|'success'|'warning'|'error'} type - The type of the notification.
 * @param {string} [link] - An optional link for the notification.
 */
const notifyAdmin = async (req, message, type, link) => {
  try {
    const adminQuery = `
      SELECT u.id_user FROM UTILISATEUR u
      JOIN PRIVILEGE p ON u.id_privilege = p.id_privilege
      WHERE p.nom_privilege = 'Admin' LIMIT 1`;
    const adminRes = await pool.query(adminQuery);
    if (adminRes.rows.length > 0) {
      const adminUserId = adminRes.rows[0].id_user;
      await createNotification(adminUserId, message, type, link);
    }
  } catch (notificationError) {
    console.error(`⚠️  Impossible d'envoyer la notification admin:`, notificationError.message);
  }
};

module.exports = { notifyAdmin };