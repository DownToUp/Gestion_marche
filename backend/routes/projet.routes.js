const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const logger = require('../services/logger.service');
const { verifyToken } = require('../middleware/auth.middleware');

// router.use(verifyToken); // Sécurité temporairement désactivée

/* ROUTES CRUD PROJET */

router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT p.*, b.beneficiaire as beneficiaire_nom
      FROM projet p
      LEFT JOIN beneficiaire b ON p.codbeni = b.codbeni
      ORDER BY p.code_projet
    `);
    res.json(rows);
  } catch (err) {
    logger.error('❌ Erreur GET projets:', { error: err.message });
    res.status(500).json({ error: 'Erreur serveur', details: err.message });
  }
});

router.post('/', /* isAdmin, */ async (req, res) => { // Sécurité temporairement désactivée
  const { codproj, projet, codbeni } = req.body;
  try {
    const { rows } = await pool.query(
      'INSERT INTO projet (code_projet, designation, codbeni) VALUES ($1, $2, $3) RETURNING *',
      [codproj, projet, codbeni || null]
    );
    logger.info(`Projet créé: ${rows[0].code_projet}`);
    res.status(201).json(rows[0]);
  } catch (err) {
    logger.error('❌ Erreur POST projet:', { error: err.message, body: req.body });
    res.status(500).json({ error: 'Erreur serveur', details: err.message });
  }
});

router.put('/:id', /* isAdmin, */ async (req, res) => { // Sécurité temporairement désactivée
  const { id } = req.params;
  const { projet, codbeni } = req.body;
  try {
    const { rowCount } = await pool.query(
      'UPDATE projet SET designation=$1, codbeni=$2 WHERE code_projet=$3',
      [projet, codbeni || null, id]
    );
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Projet non trouvé' });
    }
    logger.info(`Projet modifié: ${id}`);
    res.json({ message: 'Projet modifié avec succès' });
  } catch (err) {
    logger.error(`❌ Erreur PUT projet ${id}:`, { error: err.message, body: req.body });
    res.status(500).json({ error: 'Erreur serveur', details: err.message });
  }
});

router.delete('/:id', /* isAdmin, */ async (req, res) => { // Sécurité temporairement désactivée
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query('DELETE FROM projet WHERE code_projet=$1', [id]);
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Projet non trouvé' });
    }
    logger.info(`Projet supprimé: ${id}`);
    res.json({ message: 'Projet supprimé avec succès' });
  } catch (err) {
    logger.error(`❌ Erreur DELETE projet ${id}:`, { error: err.message });
    res.status(500).json({ error: 'Erreur serveur', details: err.message });
  }
});

module.exports = router;