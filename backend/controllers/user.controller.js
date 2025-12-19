const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const logger = require('../services/logger.service');

// Function to get user profile
exports.getProfile = async (req, res) => {
  try {
    const { id } = req.user; // User ID from authenticated token (payload: { user: { id, ... } })

    const result = await pool.query(
      'SELECT id_user, nom_complet, login, email FROM utilisateur WHERE id_user = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé.' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    logger.error(`Erreur lors de la récupération du profil pour l'ID ${req.user.id}:`, error);
    res.status(500).json({ error: 'Erreur serveur lors de la récupération du profil.' });
  }
};

// Function to update user profile (nom_complet, email)
exports.updateProfile = async (req, res) => {
  try {
    const { id } = req.user;
    const { nom_complet, email } = req.body;

    if (!nom_complet || !email) {
      return res.status(400).json({ error: 'Nom complet et email sont requis.' });
    }

    const result = await pool.query(
      'UPDATE utilisateur SET nom_complet = $1, email = $2 WHERE id_user = $3 RETURNING id_user, nom_complet, login, email',
      [nom_complet, email, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé.' });
    }

    res.json({ message: 'Profil mis à jour avec succès.', user: result.rows[0] });
  } catch (error) {
    logger.error(`Erreur lors de la mise à jour du profil pour l'ID ${req.user.id}:`, error);
    res.status(500).json({ error: 'Erreur serveur lors de la mise à jour du profil.' });
  }
};

// Function to update user password
exports.updatePassword = async (req, res) => {
  try {
    const { id } = req.user;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Le mot de passe actuel et le nouveau mot de passe sont requis.' });
    }

    // Fetch user to verify current password
    const userResult = await pool.query('SELECT password_hash FROM utilisateur WHERE id_user = $1', [id]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé.' });
    }

    const user = userResult.rows[0];
    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ error: 'Mot de passe actuel incorrect.' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password in DB
    await pool.query('UPDATE utilisateur SET password_hash = $1 WHERE id_user = $2', [hashedPassword, id]);

    res.json({ message: 'Mot de passe mis à jour avec succès.' });
  } catch (error) {
    logger.error(`Erreur lors de la mise à jour du mot de passe pour l'ID ${req.user.id}:`, error);
    res.status(500).json({ error: 'Erreur serveur lors de la mise à jour du mot de passe.' });
  }
};

// Get all users
exports.getAllUsers = async (req, res) => {
  try {
    const result = await pool.query('SELECT id_user, nom_complet, login, email FROM utilisateur ORDER BY id_user ASC');
    res.json(result.rows);
  } catch (error) {
    logger.error('Erreur lors de la récupération des utilisateurs:', error);
    res.status(500).json({ error: 'Erreur serveur lors de la récupération des utilisateurs.' });
  }
};

// Get current user info (with avatar)
exports.getCurrentUser = async (req, res) => {
  try {
    const { id } = req.user;

    const result = await pool.query(
      'SELECT id_user, nom_complet, login, email, avatar_url FROM utilisateur WHERE id_user = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé.' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    logger.error(`Erreur lors de la récupération de l'utilisateur:`, error);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
};

// Upload avatar
exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Aucun fichier téléchargé.' });
    }

    const { id } = req.user;
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;

    // Delete old avatar file if exists
    const oldAvatarResult = await pool.query(
      'SELECT avatar_url FROM utilisateur WHERE id_user = $1',
      [id]
    );

    if (oldAvatarResult.rows[0]?.avatar_url) {
      const fs = require('fs');
      const oldPath = `uploads/avatars/${oldAvatarResult.rows[0].avatar_url.split('/').pop()}`;
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    // Update database with new avatar URL
    await pool.query(
      'UPDATE utilisateur SET avatar_url = $1 WHERE id_user = $2',
      [avatarUrl, id]
    );

    res.json({
      message: 'Avatar téléchargé avec succès',
      avatar_url: avatarUrl
    });
  } catch (error) {
    logger.error('Erreur lors du téléchargement de l\'avatar:', error);
    res.status(500).json({ error: 'Erreur serveur lors du téléchargement.' });
  }
};
