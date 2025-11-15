const { pool } = require('../db');
const jwt = require('jsonwebtoken');
const { PermissionsMap } = require('../config/permissionsMap');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'votre_super_secret_par_defaut';

/**
 * Middleware pour vérifier le token et attacher l'utilisateur à la requête.
 */
const protect = async (req, res, next) => {
  let token;
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Non autorisé, token manquant ou mal formaté.' });
    }
    token = authHeader.split(' ')[1];
    
    // Vérifier et décoder le jeton
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Récupérer l'utilisateur à partir de la BDD (sans le mot de passe)
    const query = `
      SELECT u.id_user, u.login, u.nom_complet, u.email, u.bureau, u.avatar_url, p.nom_privilege 
      FROM UTILISATEUR u 
      LEFT JOIN PRIVILEGE p ON u.id_privilege = p.id_privilege
      WHERE u.id_user = $1
    `;
    const result = await pool.query(query, [decoded.id]);

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Token invalide ou utilisateur introuvable.' });
    }

    // Attacher l'objet utilisateur à la requête
    req.user = result.rows[0];
    next(); // Passe à la prochaine fonction (la logique de la route)

  } catch (error) {
    console.error('❌ Erreur d\'authentification:', error);
    res.status(401).json({ message: 'Non autorisé, le jeton a échoué ou est expiré.' });
  }
};

/**
 * Middleware pour vérifier les rôles de l'utilisateur.
 * @param {string[]} roles - Tableau des rôles autorisés.
 */
const authorize = (roles = []) => {
  if (typeof roles === 'string') {
    roles = [roles];
  }
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.nom_privilege)) {
      return res.status(403).json({ message: `Accès refusé. Rôle requis: ${roles.join(' ou ')}.` });
    }
    next();
  };
};

/**
 * Middleware de vérification de permission (can)
 * Vérifie si l'utilisateur peut effectuer une {action} sur une {ressource}.
 * @param {string} action - L'action à vérifier (ex: 'create', 'read').
 * @param {string} resource - La ressource concernée (ex: 'utilisateurs').
 */
const can = (action, resource) => {
    return (req, res, next) => {
        if (!req.user || !req.user.nom_privilege) {
            return res.status(403).json({ message: 'Accès refusé. Rôle non défini.' });
        }
        
        const userRole = req.user.nom_privilege;
        const rolePermissions = PermissionsMap[userRole];
        
        if (!rolePermissions) {
            return res.status(403).json({ message: 'Rôle non reconnu dans la matrice de permissions.' });
        }
        
        const allowedActions = rolePermissions[resource] || [];

        if (allowedActions.includes(action)) {
            return next();
        }
        return res.status(403).json({ message: `Accès refusé. Vous n'avez pas la permission '${action}' sur la ressource '${resource}'.` });
    };
};

module.exports = { protect, authorize, can };