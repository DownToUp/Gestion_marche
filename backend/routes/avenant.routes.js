const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const logger = require('../services/logger.service');
const { verifyToken } = require('../middleware/auth.middleware');

// GET /avenants?marche_id=X - Récupérer tous les avenants pour un marché
router.get('/', verifyToken, async (req, res) => {
    const { marche_id } = req.query;
    if (!marche_id) {
        return res.status(400).json({ error: 'Le paramètre marche_id est requis.' });
    }

    try {
        const { rows } = await pool.query(
            'SELECT a.*, u.nom_complet as created_by_user FROM avenant a LEFT JOIN utilisateur u ON a.created_by_user_id = u.id_user WHERE a.id_marche = $1 ORDER BY a.date_demande DESC',
            [marche_id]
        );
        res.json(rows);
    } catch (err) {
        logger.error(`Erreur GET avenants pour marché ${marche_id}:`, { error: err.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// POST /avenants - Créer un nouvel avenant
router.post('/', [verifyToken, isAdmin], async (req, res) => {
    const { id_marche, reference, objet, montant, observation } = req.body;
    const userId = req.user.id;

    try {
        const { rows } = await pool.query(
            'INSERT INTO avenant (id_marche, reference, objet, montant, observation, created_by_user_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [id_marche, reference, objet, montant, observation, userId]
        );
        logger.info(`Avenant créé par ${req.user.login}: ID ${rows[0].id_avenant}`);
        res.status(201).json(rows[0]);
    } catch (err) {
        logger.error('Erreur POST avenant:', { error: err.message, body: req.body });
        if (err.code === '23505') {
            return res.status(409).json({ error: `La référence d'avenant '${reference}' existe déjà.` });
        }
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// PATCH /avenants/:id/etat - Mettre à jour l'état d'un avenant
router.patch('/:id/etat', [verifyToken, isAdmin], async (req, res) => {
    // Dans un vrai scénario, cette route pourrait être accessible au fournisseur via un lien sécurisé.
    // Pour l'instant, seul un admin peut changer l'état.
    // ... implémentation de la mise à jour de l'état ...
    res.status(501).json({ message: 'Fonctionnalité non implémentée.' });
});

module.exports = router;