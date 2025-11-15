const { pool } = require('../db');
const fs = require('fs');
const path = require('path');

/**
 * Crée une notification pour un utilisateur.
 * @param {number} userId - L'ID de l'utilisateur.
 * @param {string} message - Le message de la notification.
 * @param {string} [type='info'] - Le type de notification ('info', 'success', 'warning', 'error').
 * @param {string} [link=null] - Un lien de navigation optionnel.
 */
const createNotification = async (userId, message, type = 'info', link = null) => {
  try {
    const query = `
      INSERT INTO notifications (id_user, message, type, link)
      VALUES ($1, $2, $3, $4)
    `;
    await pool.query(query, [userId, message, type, link]);

    // Archivage de la notification dans un fichier log
    const logMessage = `${new Date().toISOString()} [${type.toUpperCase()}] - UserID: ${userId} - Message: ${message}\n`;
    const logFilePath = path.join(__dirname, '..', 'logs', 'notification.log');
    
    // Assurer que le dossier logs existe
    fs.mkdirSync(path.dirname(logFilePath), { recursive: true });
    fs.appendFileSync(logFilePath, logMessage);

  } catch (error) {
    console.error('❌ Erreur lors de la création de la notification:', error);
  }
};

module.exports = { createNotification };