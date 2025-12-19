const pool = require('../config/db');
const logger = require('../services/logger.service');
const { broadcast } = require('../services/notification.service');

/**
 * Récupérer toutes les familles
 */
exports.getAllFamilles = async (req, res) => {
    const { search } = req.query;
    try {
        let query = 'SELECT * FROM famille';
        const queryParams = [];

        if (search) {
            query += ' WHERE famille ILIKE $1 OR CAST(codfam AS TEXT) ILIKE $1';
            queryParams.push(`%${search}%`);
        }

        query += ' ORDER BY codfam';

        const { rows } = await pool.query(query, queryParams);
        res.json(rows);
    } catch (err) {
        logger.error('❌ Erreur GET familles:', { error: err.message });
        res.status(500).json({ error: 'Erreur serveur', details: err.message });
    }
};

/**
 * Créer une nouvelle famille
 */
exports.createFamille = async (req, res) => {
    const { codfam, famille } = req.body;

    if (!famille) {
        return res.status(400).json({ error: 'Le nom de la famille est requis.' });
    }

    try {
        const { rows } = await pool.query(
            'INSERT INTO famille (codfam, famille) VALUES ($1, $2) RETURNING *',
            [codfam, famille]
        );
        const nouvelleFamille = rows[0];

        logger.info(`Famille créée: ${nouvelleFamille.codfam}`, { user: req.user?.login });

        if (broadcast) {
            broadcast({
                type: 'FAMILLE_ADDED',
                message: `Nouvelle famille ajoutée : ${nouvelleFamille.famille}`,
                payload: nouvelleFamille,
            });
        }

        res.status(201).json(nouvelleFamille);
    } catch (err) {
        logger.error('❌ Erreur POST famille:', { error: err.message, body: req.body });
        res.status(500).json({ error: 'Erreur serveur', details: err.message });
    }
};

/**
 * Mettre à jour une famille
 */
exports.updateFamille = async (req, res) => {
    const { id } = req.params;
    const { famille } = req.body;

    if (!famille) {
        return res.status(400).json({ error: 'Le nom de la famille est requis.' });
    }

    try {
        const { rows, rowCount } = await pool.query(
            'UPDATE famille SET famille=$1 WHERE codfam=$2 RETURNING *',
            [famille, id]
        );

        if (rowCount === 0) {
            return res.status(404).json({ error: 'Famille non trouvée' });
        }

        const familleModifiee = rows[0];
        logger.info(`Famille modifiée: ${id}`, { user: req.user?.login });

        if (broadcast) {
            broadcast({
                type: 'FAMILLE_UPDATED',
                message: `La famille #${id} a été modifiée.`,
                payload: familleModifiee,
            });
        }

        res.json(familleModifiee);
    } catch (err) {
        logger.error(`❌ Erreur PUT famille ${id}:`, { error: err.message, body: req.body });
        res.status(500).json({ error: 'Erreur serveur', details: err.message });
    }
};

/**
 * Supprimer une famille
 */
exports.deleteFamille = async (req, res) => {
    const { id } = req.params;

    try {
        const { rowCount } = await pool.query('DELETE FROM famille WHERE codfam=$1', [id]);

        if (rowCount === 0) {
            return res.status(404).json({ error: 'Famille non trouvée' });
        }

        logger.info(`Famille supprimée: ${id}`, { user: req.user?.login });

        if (broadcast) {
            broadcast({
                type: 'FAMILLE_DELETED',
                message: `La famille #${id} a été supprimée.`,
                payload: { codfam: id },
            });
        }

        res.status(204).send();
    } catch (err) {
        logger.error(`❌ Erreur DELETE famille ${id}:`, { error: err.message });
        res.status(500).json({ error: 'Erreur serveur', details: err.message });
    }
};

/**
 * Exporter les familles en Excel
 */
exports.exportToExcel = async (req, res) => {
    try {
        const { exportToExcel } = require('../utils/excel-export');

        const { rows } = await pool.query('SELECT * FROM famille ORDER BY codfam');

        const columns = [
            { header: 'Code', key: 'codfam', width: 15 },
            { header: 'Famille', key: 'famille', width: 40 }
        ];

        const buffer = await exportToExcel(rows, columns, 'Familles', 'familles');

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=familles.xlsx');
        res.send(buffer);
    } catch (err) {
        logger.error('Erreur export Excel familles:', { error: err.message });
        res.status(500).json({ error: 'Erreur lors de l\'export Excel' });
    }
};

/**
 * Exporter les familles en PDF
 */
exports.exportToPDF = async (req, res) => {
    try {
        const { exportToPDF } = require('../utils/pdf-export');

        const { rows } = await pool.query('SELECT * FROM famille ORDER BY codfam');

        const columns = [
            { header: 'Code', dataKey: 'codfam' },
            { header: 'Famille', dataKey: 'famille' }
        ];

        const buffer = exportToPDF(rows, columns, 'Liste des Familles d\'Articles', 'familles');

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=familles.pdf');
        res.send(buffer);
    } catch (err) {
        logger.error('Erreur export PDF familles:', { error: err.message });
        res.status(500).json({ error: 'Erreur lors de l\'export PDF' });
    }
};
