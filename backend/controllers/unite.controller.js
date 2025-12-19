const pool = require('../config/db');
const logger = require('../services/logger.service');

exports.getAllUnites = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM unite ORDER BY designation');
        res.json(result.rows);
    } catch (err) {
        logger.error('Erreur lors de la récupération des unités', { error: err.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.createUnite = async (req, res) => {
    const { codunitee, designation } = req.body;
    try {
        const result = await pool.query(
            'INSERT INTO unite (codunitee, designation) VALUES ($1, $2) RETURNING *',
            [codunitee, designation]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        logger.error('Erreur lors de la création de l\'unité', { error: err.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.updateUnite = async (req, res) => {
    const { id } = req.params;
    const { designation } = req.body;
    try {
        const result = await pool.query(
            'UPDATE unite SET designation = $1 WHERE codunitee = $2 RETURNING *',
            [designation, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Unité non trouvée' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        logger.error('Erreur lors de la mise à jour de l\'unité', { error: err.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
};

exports.deleteUnite = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM unite WHERE codunitee = $1', [id]);
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Unité non trouvée' });
        }
        res.json({ message: 'Unité supprimée avec succès' });
    } catch (err) {
        logger.error('Erreur lors de la suppression de l\'unité', { error: err.message });
        res.status(500).json({ error: 'Erreur serveur' });
    }
};
