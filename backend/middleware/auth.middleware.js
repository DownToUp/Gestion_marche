const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const logger = require('../services/logger.service');

// Middleware pour vérifier le token JWT
exports.verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({ error: 'Accès non autorisé. Token manquant.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      logger.warn('Tentative d\'accès avec un token invalide', { token, error: err.message });
      return res.status(403).json({ error: 'Token invalide ou expiré.' });
    }

    // Handle both old and new token formats for backward compatibility
    if (decoded.user) {
      req.user = decoded.user;
    } else {
      req.user = decoded;
    }

    // Remove privilege field if it exists (for backward compatibility)
    if (req.user.privilege) {
      delete req.user.privilege;
    }

    next();
  });
};