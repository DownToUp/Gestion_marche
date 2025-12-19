const { WebSocketServer } = require('ws');
const pool = require('../config/db');

let wss;

/**
 * Initialise le serveur WebSocket.
 * @param {http.Server} server - Le serveur HTTP auquel s'attacher.
 */
function init(server) {
  wss = new WebSocketServer({ server });

  wss.on('connection', ws => {
    console.log('✅ Client WebSocket connecté.');
    ws.on('close', () => {
      console.log('🔌 Client WebSocket déconnecté.');
    });
  });
}

/**
 * Diffuse un message à tous les clients connectés ET sauvegarde en base de données.
 * @param {object} data - L'objet de données à envoyer.
 */
async function broadcast(data) {
  try {
    // 1. Sauvegarder en base de données pour TOUS les utilisateurs
    // On récupère d'abord tous les IDs utilisateurs
    const usersRes = await pool.query('SELECT id_user FROM utilisateur');
    const users = usersRes.rows;

    // On prépare les insertions
    const type = data.type || 'INFO';
    const message = data.message || 'Nouvelle notification';
    const entityType = data.payload?.entityType || null; // À adapter selon le payload
    const entityId = data.payload?.id || null;

    for (const user of users) {
      await pool.query(
        `INSERT INTO notifications(user_id, type, entity_type, entity_id, message)
         VALUES($1, $2, $3, $4, $5)`,
        [user.id_user, type, entityType, entityId, message]
      );
    }

    // 2. Diffuser via WebSocket
    if (wss && wss.clients) {
      wss.clients.forEach(client => {
        if (client.readyState === client.OPEN) {
          client.send(JSON.stringify(data));
        }
      });
    }
  } catch (error) {
    console.error('❌ Erreur lors de la diffusion/sauvegarde de la notification:', error);
  }
}

module.exports = { init, broadcast };