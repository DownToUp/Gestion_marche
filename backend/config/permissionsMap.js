// config/permissionsMap.js

// Définition des Actions disponibles (Permissions fines)
const ACTIONS = {
    READ: 'read',
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    GERER_ROLES: 'gerer_roles', // Droit spécifique pour changer les rôles
};

// Définition des Ressources/Fonctionnalités
const RESOURCES = {
    UTILISATEURS: 'utilisateurs',
    ARTICLES: 'articles',
    MARCHES: 'marches',
    // Ajoutez d'autres ressources ici au fur et à mesure
};

/**
 * Matrice de Permissions (Rôle => Ressource => Actions autorisées)
 * Une MAP garantit la simplicité et l'accès rapide aux permissions.
 */
const PermissionsMap = {
    // ----------------------------------------------------
    // ADMIN : Tous les droits
    'Admin': {
        [RESOURCES.UTILISATEURS]: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE, ACTIONS.DELETE, ACTIONS.GERER_ROLES],
        [RESOURCES.ARTICLES]: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE, ACTIONS.DELETE],
        [RESOURCES.MARCHES]: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE, ACTIONS.DELETE],
    },
    
    // ----------------------------------------------------
    // SUPERVISEUR : Gestion opérationnelle
    'Superviseur': {
        [RESOURCES.UTILISATEURS]: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE], // Ne peut pas supprimer ni gérer les rôles
        [RESOURCES.ARTICLES]: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE],
        [RESOURCES.MARCHES]: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE],
    },
    
    // ----------------------------------------------------
    // CONSULTANT : Lecture seule
    'Consultant': {
        [RESOURCES.UTILISATEURS]: [ACTIONS.READ],
        [RESOURCES.ARTICLES]: [ACTIONS.READ],
        [RESOURCES.MARCHES]: [ACTIONS.READ],
    },

    // ----------------------------------------------------
    // USER : Droits très limités
    'User': {
        [RESOURCES.UTILISATEURS]: [], // Ne voit même pas la liste
        [RESOURCES.ARTICLES]: [ACTIONS.READ],
        [RESOURCES.MARCHES]: [ACTIONS.READ],
    },
};

module.exports = { PermissionsMap, ACTIONS, RESOURCES };