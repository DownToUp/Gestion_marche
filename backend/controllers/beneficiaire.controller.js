const pool = require('../config/db');
const logger = require('../services/logger.service');
const { broadcast } = require('../services/notification.service');

/**
 * Get all beneficiaires
 */
exports.getAllBeneficiaires = async (req, res) => {
    const { search } = req.query;
    try {
        let query = 'SELECT * FROM beneficiaire';
        const queryParams = [];
        if (search) {
            query += ' WHERE nom_complet ILIKE $1 OR beneficiaire ILIKE $1 OR CAST(codbeni AS TEXT) ILIKE $1';
            queryParams.push(`%${search}%`);
        }
        query += ' ORDER BY codbeni';
        const { rows } = await pool.query(query, queryParams);
        res.json(rows);
    } catch (err) {
        logger.error('Erreur GET beneficiaires:', { error: err.message });
        res.status(500).json({ error: 'Erreur serveur', details: err.message });
    }
};

/**
 * Create beneficiaire
 */
exports.createBeneficiaire = async (req, res) => {
    const { beneficiaire, nom_complet } = req.body;

    if (!nom_complet) {
        return res.status(400).json({ error: 'Le nom complet est requis.' });
    }

    try {
        // Note: Assuming codbeni is SERIAL/AUTO_INCREMENT. If not, we might need to generate it.
        const { rows } = await pool.query(
            'INSERT INTO beneficiaire (beneficiaire, nom_complet) VALUES ($1, $2) RETURNING *',
            [beneficiaire || '', nom_complet]
        );
        const nouveauBenef = rows[0];

        logger.info(`Bénéficiaire créé: ${nouveauBenef.codbeni}`, { user: req.user?.login });

        if (broadcast) {
            broadcast({
                type: 'BENEFICIAIRE_ADDED',
                message: `Nouveau bénéficiaire ajouté : ${nouveauBenef.nom_complet}`,
                payload: nouveauBenef,
            });
        }

        res.status(201).json(nouveauBenef);
    } catch (err) {
        logger.error('Erreur POST beneficiaire:', { error: err.message });
        res.status(500).json({ error: 'Erreur serveur', details: err.message });
    }
};

/**
 * Update beneficiaire
 */
exports.updateBeneficiaire = async (req, res) => {
    const { id } = req.params;
    const { beneficiaire, nom_complet } = req.body;

    try {
        const { rows, rowCount } = await pool.query(
            'UPDATE beneficiaire SET beneficiaire=$1, nom_complet=$2 WHERE codbeni=$3 RETURNING *',
            [beneficiaire || '', nom_complet, id]
        );

        if (rowCount === 0) {
            return res.status(404).json({ error: 'Bénéficiaire non trouvé' });
        }

        const benefModifie = rows[0];
        logger.info(`Bénéficiaire modifié: ${id}`, { user: req.user?.login });

        if (broadcast) {
            broadcast({
                type: 'BENEFICIAIRE_UPDATED',
                message: `Le bénéficiaire #${id} a été modifié.`,
                payload: benefModifie,
            });
        }

        res.json(benefModifie);
    } catch (err) {
        logger.error(`Erreur PUT beneficiaire ${id}:`, { error: err.message });
        res.status(500).json({ error: 'Erreur serveur', details: err.message });
    }
};

/**
 * Delete beneficiaire
 */
exports.deleteBeneficiaire = async (req, res) => {
    const { id } = req.params;

    try {
        const { rowCount } = await pool.query('DELETE FROM beneficiaire WHERE codbeni=$1', [id]);

        if (rowCount === 0) {
            return res.status(404).json({ error: 'Bénéficiaire non trouvé' });
        }

        logger.info(`Bénéficiaire supprimé: ${id}`, { user: req.user?.login });

        if (broadcast) {
            broadcast({
                type: 'BENEFICIAIRE_DELETED',
                message: `Le bénéficiaire #${id} a été supprimé.`,
                payload: { codbeni: id },
            });
        }

        res.status(204).send();
    } catch (err) {
        logger.error(`Erreur DELETE beneficiaire ${id}:`, { error: err.message });
        res.status(500).json({ error: 'Erreur serveur', details: err.message });
    }
};

/**
 * Export to Excel
 */
exports.exportToExcel = async (req, res) => {
    try {
        const { exportToExcel } = require('../utils/excel-export');
        const { rows } = await pool.query('SELECT * FROM beneficiaire ORDER BY codbeni');

        const columns = [
            { header: 'Code', key: 'codbeni', width: 10 },
            { header: 'Bénéficiaire', key: 'beneficiaire', width: 30 },
            { header: 'Nom Complet', key: 'nom_complet', width: 40 }
        ];

        const buffer = await exportToExcel(rows, columns, 'Bénéficiaires', 'beneficiaires');

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=beneficiaires.xlsx');
        res.send(buffer);
    } catch (err) {
        logger.error('Erreur export Excel beneficiaires:', { error: err.message });
        res.status(500).json({ error: 'Erreur lors de l\'export Excel' });
    }
};

/**
 * Export to PDF
 */
exports.exportToPDF = async (req, res) => {
    try {
        const { exportToPDF } = require('../utils/pdf-export');
        const { rows } = await pool.query('SELECT * FROM beneficiaire ORDER BY codbeni');

        const columns = [
            { header: 'Code', dataKey: 'codbeni' },
            { header: 'Bénéficiaire', dataKey: 'beneficiaire' },
            { header: 'Nom Complet', dataKey: 'nom_complet' }
        ];

        const buffer = exportToPDF(rows, columns, 'Liste des Bénéficiaires', 'beneficiaires');

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=beneficiaires.pdf');
        res.send(buffer);
    } catch (err) {
        logger.error('Erreur export PDF beneficiaires:', { error: err.message });
        res.status(500).json({ error: 'Erreur lors de l\'export PDF' });
    }
};
