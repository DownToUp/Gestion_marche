const pool = require('../config/db');
const logger = require('../services/logger.service');
const { broadcast } = require('../services/notification.service');

/**
 * Récupérer tous les fournisseurs, avec une option de recherche.
 */
exports.getAllFournisseurs = async (req, res) => {
  const { search } = req.query;
  try {
    let query = 'SELECT * FROM fournisseur';
    const queryParams = [];
    if (search) {
      query += ' WHERE designation ILIKE $1 OR abrfour ILIKE $1 OR email ILIKE $1 OR representant ILIKE $1';
      queryParams.push(`%${search}%`);
    }
    query += ' ORDER BY designation';
    const { rows } = await pool.query(query, queryParams);
    res.json(rows);
  } catch (err) {
    logger.error('❌ Erreur GET fournisseurs :', { error: err.message, query: req.query });
    res.status(500).json({ error: 'Erreur serveur', details: err.message });
  }
};

/**
 * Récupérer un fournisseur par son ID.
 */
exports.getFournisseurById = async (req, res) => {
  const { id } = req.params;
  try {
    const { rows } = await pool.query('SELECT * FROM fournisseur WHERE codfour = $1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Fournisseur non trouvé.' });
    }
    res.json(rows[0]);
  } catch (err) {
    logger.error(`❌ Erreur GET fournisseur ${id}:`, { error: err.message });
    res.status(500).json({ error: 'Erreur serveur', details: err.message });
  }
};

/**
 * Créer un nouveau fournisseur.
 */
exports.createFournisseur = async (req, res) => {
  const { abrfour, designation, adresse, tel, fax, representant, email } = req.body;

  if (!designation) {
    return res.status(400).json({ error: 'La désignation du fournisseur est requise.' });
  }

  try {
    // Auto-generate code if not provided
    let fournisseurCode = abrfour;
    if (!fournisseurCode) {
      // Generate code from designation (first 3 letters + sequential number)
      const baseCode = designation.substring(0, 3).toUpperCase();
      const { rows: existing } = await pool.query(
        'SELECT codfour FROM fournisseur WHERE codfour LIKE $1 ORDER BY codfour DESC LIMIT 1',
        [`${baseCode}%`]
      );

      let nextNumber = 1;
      if (existing.length > 0) {
        const lastCode = existing[0].codfour;
        const numberPart = lastCode.replace(baseCode, '');
        const parsedNumber = parseInt(numberPart) || 0;
        nextNumber = parsedNumber + 1;
      }

      fournisseurCode = `${baseCode}${nextNumber.toString().padStart(3, '0')}`;
    }

    const { rows } = await pool.query(
      'INSERT INTO fournisseur (abrfour, designation, adresse, tel, fax, representant, email) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [fournisseurCode, designation, adresse, tel, fax, representant, email]
    );
    const nouveauFournisseur = rows[0];
    logger.info(`Fournisseur créé par ${req.user?.login || 'system'}: ${nouveauFournisseur.codfour}`);
    if (broadcast) {
      broadcast({
        type: 'FOURNISSEUR_ADDED',
        message: `Nouveau fournisseur ajouté : ${nouveauFournisseur.designation}`,
        payload: nouveauFournisseur,
      });
    }
    res.status(201).json(nouveauFournisseur);
  } catch (err) {
    logger.error(`Erreur lors de la création du fournisseur: ${err.message}`, { body: req.body, user: req.user?.login });
    res.status(500).json({ error: 'Erreur serveur', details: err.message });
  }
};

/**
 * Mettre à jour un fournisseur.
 */
exports.updateFournisseur = async (req, res) => {
  const { id } = req.params;
  const { abrfour, designation, adresse, tel, fax, representant, email } = req.body;

  if (!designation) {
    return res.status(400).json({ error: 'La désignation du fournisseur est requise.' });
  }

  try {
    const { rows, rowCount } = await pool.query(
      'UPDATE fournisseur SET abrfour=$1, designation=$2, adresse=$3, tel=$4, fax=$5, representant=$6, email=$7 WHERE codfour=$8 RETURNING *',
      [abrfour, designation, adresse, tel, fax, representant, email, id]
    );
    if (rowCount === 0) {
      return res.status(404).json({ error: "Fournisseur non trouvé 😕" });
    }
    const fournisseurModifie = rows[0];
    logger.info(`Fournisseur modifié par ${req.user?.login || 'system'}: ${id}`);
    if (broadcast) {
      broadcast({
        type: 'FOURNISSEUR_UPDATED',
        message: `Le fournisseur #${id} a été modifié.`,
        payload: fournisseurModifie,
      });
    }
    res.json(fournisseurModifie);
  } catch (err) {
    logger.error(`Erreur lors de la modification du fournisseur ${id}: ${err.message}`, { body: req.body, user: req.user?.login });
    res.status(500).json({ error: 'Erreur serveur', details: err.message });
  }
};

/**
 * Supprimer un fournisseur.
 */
exports.deleteFournisseur = async (req, res) => {
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query('DELETE FROM fournisseur WHERE codfour=$1', [id]);
    if (rowCount === 0) {
      return res.status(404).json({ error: "Fournisseur non trouvé 😕" });
    }
    logger.info(`Fournisseur supprimé par ${req.user?.login || 'system'}: ${id}`);
    if (broadcast) {
      broadcast({
        type: 'FOURNISSEUR_DELETED',
        message: `Le fournisseur #${id} a été supprimé.`,
        payload: { codfour: id },
      });
    }
    res.status(204).send(); // 204 No Content
  } catch (err) {
    logger.error(`Erreur lors de la suppression du fournisseur ${id}: ${err.message}`, { user: req.user?.login });
    res.status(500).json({ error: 'Erreur serveur', details: err.message });
  }
};

/**
 * Exporter les fournisseurs en Excel
 */
exports.exportToExcel = async (req, res) => {
  try {
    const { exportToExcel } = require('../utils/excel-export');

    // Récupérer tous les fournisseurs
    const { rows } = await pool.query('SELECT * FROM fournisseur ORDER BY designation');

    // Configuration des colonnes
    const columns = [
      { header: 'Code', key: 'codfour', width: 10 },
      { header: 'Abréviation', key: 'abrfour', width: 15 },
      { header: 'Désignation', key: 'designation', width: 40 },
      { header: 'Adresse', key: 'adresse', width: 40 },
      { header: 'Téléphone', key: 'tel', width: 15 },
      { header: 'Fax', key: 'fax', width: 15 },
      { header: 'Représentant', key: 'representant', width: 30 },
      { header: 'Email', key: 'email', width: 30 }
    ];

    const buffer = await exportToExcel(rows, columns, 'Fournisseurs', 'fournisseurs');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=fournisseurs.xlsx');
    res.send(buffer);
  } catch (err) {
    logger.error('Erreur export Excel fournisseurs:', { error: err.message });
    res.status(500).json({ error: 'Erreur lors de l\'export Excel' });
  }
};

/**
 * Exporter les fournisseurs en PDF
 */
exports.exportToPDF = async (req, res) => {
  try {
    const { exportToPDF } = require('../utils/pdf-export');

    // Récupérer tous les fournisseurs
    const { rows } = await pool.query('SELECT * FROM fournisseur ORDER BY designation');

    // Configuration des colonnes
    const columns = [
      { header: 'Code', dataKey: 'codfour' },
      { header: 'Désignation', dataKey: 'designation' },
      { header: 'Téléphone', dataKey: 'tel' },
      { header: 'Email', dataKey: 'email' }
    ];

    const buffer = exportToPDF(rows, columns, 'Liste des Fournisseurs', 'fournisseurs');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=fournisseurs.pdf');
    res.send(buffer);
  } catch (err) {
    logger.error('Erreur export PDF fournisseurs:', { error: err.message });
    res.status(500).json({ error: 'Erreur lors de l\'export PDF' });
  }
};
