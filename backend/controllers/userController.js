const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { createNotification } = require('../services/notificationService');
const { PermissionsMap } = require('../config/permissionsMap');
const { notifyAdmin } = require('../utils/notificationUtils');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'votre_super_secret_par_defaut';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';

/**
 * @desc    Authenticate user & get token
 * @route   POST /api/users/login
 * @access  Public
 */
exports.login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Nom d\'utilisateur et mot de passe requis.' });
  }

  try {
    const query = `
      SELECT u.*, p.nom_privilege 
      FROM UTILISATEUR u
      LEFT JOIN PRIVILEGE p ON u.id_privilege = p.id_privilege
      WHERE u.login = $1
    `;
    const result = await pool.query(query, [username]);

    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Identifiants incorrects.' });
    }

    const user = result.rows[0];
    
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Identifiants incorrects.' });
    }

    // Generate JWT
    const token = jwt.sign({ id: user.id_user }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN,
    });

    await pool.query('UPDATE UTILISATEUR SET last_login = NOW() WHERE id_user = $1', [user.id_user]);
    await createNotification(user.id_user, `Connexion réussie`, 'success');

    // Prepare user object to send back (without sensitive info)
    const userResponse = {
      id: user.id_user,
      name: user.nom_complet,
      username: user.login,
      email: user.email,
      role: user.nom_privilege, // Utiliser le nom du privilège tel quel, sans le modifier
      permissions: [], // You can add permissions logic here later
      bureau: user.bureau,
      avatar_url: user.avatar_url
    };

    // Récupérer la map de permissions pour le rôle de l'utilisateur
    const userPermissions = PermissionsMap[user.nom_privilege] || {};

    res.json({
      success: true,
      token,
      data: {
        ...userResponse,
        permissions: userPermissions // Envoyer les permissions au frontend
      }
    });

  } catch (error) {
    console.error('❌ Erreur lors de la connexion:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la connexion.' });
  }
};

/**
 * @desc    Get user profile
 * @route   GET /api/users/profile
 * @access  Private
 */
exports.getProfile = async (req, res) => {
  // Le middleware 'protect' a déjà récupéré l'utilisateur et l'a mis dans req.user.
  // Il suffit de le renvoyer dans le format attendu par le frontend.
  try {
    const user = req.user;
    const userResponse = {
      id: user.id_user,
      name: user.nom_complet,
      username: user.login,
      email: user.email,
      role: user.nom_privilege,
      permissions: [], // À implémenter si vous avez une logique de permissions fines
      bureau: user.bureau,
      avatar_url: user.avatar_url
    };
    res.json({ success: true, data: userResponse });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la récupération du profil.' });
  }
};
/**
 * @desc    Get all users
 * @route   GET /api/users
 * @access  Private/Admin
 */
exports.index = async (req, res) => {
    try {
        const query = `
            SELECT u.id_user, u.nom_complet, u.email, u.avatar_url, p.nom_privilege 
            FROM UTILISATEUR u
            LEFT JOIN PRIVILEGE p ON u.id_privilege = p.id_privilege
            ORDER BY u.nom_complet ASC
        `;
        const result = await pool.query(query);
        // Pour être cohérent avec les autres endpoints (articles, fournisseurs, etc.),
        // nous renvoyons un objet avec une propriété 'data'.
        res.json({
            success: true,
            data: result.rows 
        });
    } catch (error) {
        console.error('❌ Erreur récupération utilisateurs:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur.' });
    }
};

/**
 * @desc    Create a user
 * @route   POST /api/users
 * @access  Private/Admin
 */
exports.store = async (req, res) => {
    const { name, username, email, password, role, bureau } = req.body;

    if (!name || !username || !password || !role) {
        return res.status(400).json({ success: false, message: 'Veuillez fournir nom, login, mot de passe et rôle.' });
    }

    try {
        // Vérifier si le login ou l'email existe déjà
        const existingUser = await pool.query('SELECT * FROM UTILISATEUR WHERE login = $1 OR email = $2', [username, email]);
        if (existingUser.rows.length > 0) {
            return res.status(409).json({ success: false, message: 'Le login ou l\'email est déjà utilisé.' });
        }

        // Hacher le mot de passe
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // Récupérer l'ID du privilège à partir de son nom
        const privilegeResult = await pool.query('SELECT id_privilege FROM PRIVILEGE WHERE nom_privilege = $1', [role]);
        if (privilegeResult.rows.length === 0) {
            return res.status(400).json({ success: false, message: 'Le rôle spécifié est invalide.' });
        }
        const id_privilege = privilegeResult.rows[0].id_privilege;

        // Insérer le nouvel utilisateur
        const newUserResult = await pool.query(
            `INSERT INTO UTILISATEUR (nom_complet, login, email, password_hash, id_privilege, bureau)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id_user, nom_complet, login, email, bureau`,
            [name, username, email, passwordHash, id_privilege, bureau]
        );

        const newUser = newUserResult.rows[0];

        await notifyAdmin(req, `${req.user.nom_complet} a créé l'utilisateur : ${newUser.nom_complet}`, 'success', `/admin/users`);

        res.status(201).json({ success: true, data: newUser });

    } catch (error) {
        console.error('❌ Erreur lors de la création de l\'utilisateur:', error);
        res.status(500).json({ success: false, message: 'Erreur serveur lors de la création de l\'utilisateur.' });
    }
};

/**
 * @desc    Update a user
 * @route   PUT /api/users/:id
 * @access  Private/Admin or Supervisor
 */
exports.update = async (req, res) => {
    const { id } = req.params;
    const { name, email, role, bureau, permissions } = req.body;

    try {
        let id_privilege;
        if (role) {
            const privilegeResult = await pool.query('SELECT id_privilege FROM PRIVILEGE WHERE nom_privilege = $1', [role]);
            if (privilegeResult.rows.length === 0) {
                return res.status(400).json({ success: false, message: 'Le rôle spécifié est invalide.' });
            }
            id_privilege = privilegeResult.rows[0].id_privilege;
        }

        // Note: La mise à jour des permissions n'est pas gérée ici car la table n'existe pas encore.
        const result = await pool.query(
            `UPDATE UTILISATEUR 
             SET nom_complet = $1, email = $2, id_privilege = $3, bureau = $4
             WHERE id_user = $5 RETURNING *`,
            [name, email, id_privilege, bureau, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
        }

        const updatedUser = result.rows[0];

        await notifyAdmin(req, `${req.user.nom_complet} a modifié l'utilisateur : ${updatedUser.nom_complet}`, 'info', `/admin/users`);

        res.json({ success: true, data: updatedUser });

    } catch (error) {
        console.error(`❌ Erreur lors de la mise à jour de l'utilisateur ${id}:`, error);
        res.status(500).json({ success: false, message: 'Erreur serveur.' });
    }
};

/**
 * @desc    Delete a user
 * @route   DELETE /api/users/:id
 * @access  Private/Admin only
 */
exports.destroy = async (req, res) => {
    const { id } = req.params;

    // Empêcher un admin de se supprimer lui-même
    if (parseInt(id, 10) === req.user.id_user) {
        return res.status(400).json({ success: false, message: 'Vous ne pouvez pas supprimer votre propre compte.' });
    }

    try {
        const userInfo = await pool.query('SELECT nom_complet FROM UTILISATEUR WHERE id_user = $1', [id]);
        const nomUtilisateur = userInfo.rows.length > 0 ? userInfo.rows[0].nom_complet : `ID ${id}`;

        const result = await pool.query('DELETE FROM UTILISATEUR WHERE id_user = $1', [id]);
        if (result.rowCount === 0) {
            return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
        }

        await notifyAdmin(req, `${req.user.nom_complet} a supprimé l'utilisateur : ${nomUtilisateur}`, 'warning');

        res.json({ success: true, message: 'Utilisateur supprimé avec succès.' });
    } catch (error) {
        console.error(`❌ Erreur lors de la suppression de l'utilisateur ${id}:`, error);
        res.status(500).json({ success: false, message: 'Erreur serveur.' });
    }
};