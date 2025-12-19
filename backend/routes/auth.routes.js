const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const logger = require('../services/logger.service');

const router = express.Router();

// Clé secrète pour signer les JWT. À mettre dans un fichier .env en production !
const JWT_SECRET = process.env.JWT_SECRET || 'votre-super-secret-temporaire';

/**
 * @route   POST /auth/register
 * @desc    Inscrire un nouvel utilisateur
 */
router.post('/register', async (req, res) => {
  const { nom_complet, login, password, email } = req.body;

  if (!login || !password || !nom_complet) {
    return res.status(400).json({ error: 'Nom d\'utilisateur et mot de passe requis.' });
  }

  try {
    // Hacher le mot de passe
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Insérer l'utilisateur dans la base de données
    const { rows } = await pool.query(
      'INSERT INTO utilisateur (nom_complet, login, password_hash, email) VALUES ($1, $2, $3, $4) RETURNING id_user, login',
      [nom_complet, login, passwordHash, email]
    );

    logger.info(`Nouvel utilisateur enregistré: ${rows[0].login}`);
    res.status(201).json(rows[0]);

  } catch (err) {
    logger.error(`Erreur d'enregistrement: ${err.message}`, { login });
    // Gérer le cas où l'utilisateur existe déjà (contrainte UNIQUE)
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Ce nom d\'utilisateur est déjà pris.' });
    }
    res.status(500).json({ error: 'Erreur serveur lors de l\'enregistrement.' });
  }
});

/**
 * @route   POST /auth/login
 * @desc    Connecter un utilisateur et retourner un token JWT
 */
router.post('/login', async (req, res) => {
  const { login, password } = req.body;

  try {
    // Récupérer l'utilisateur
    const query = `
      SELECT u.id_user, u.login, u.password_hash
      FROM utilisateur u
      WHERE u.login = $1
    `;
    const { rows } = await pool.query(query, [login]);
    const user = rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Identifiants invalides.' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Identifiants invalides.' });
    }

    // Créer et signer le token JWT
    const payload = { user: { id: user.id_user, login: user.login } };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });

    // Créer une notification de connexion
    try {
      await pool.query(
        `INSERT INTO notifications (user_id, type, message) 
         VALUES ($1, $2, $3)`,
        [user.id_user, 'login', `Connexion réussie à ${new Date().toLocaleString('fr-FR')}`]
      );
    } catch (notifError) {
      console.error('Error creating login notification:', notifError);
    }

    // Log activity
    try {
      const ipAddress = req.ip || req.connection.remoteAddress;
      const userAgent = req.get('user-agent');
      await pool.query(
        `INSERT INTO activity_logs (user_id, user_login, action_type, details, ip_address, user_agent) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [user.id_user, user.login, 'login', `Connexion réussie`, ipAddress, userAgent]
      );
    } catch (logError) {
      console.error('Error logging activity:', logError);
    }

    logger.info(`Connexion réussie pour: ${user.login}`);
    res.json({ token });

  } catch (err) {
    logger.error(`Erreur de connexion: ${err.message}`, { login });
    res.status(500).json({ error: 'Erreur serveur lors de la connexion.' });
  }
});

module.exports = router;