const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const logger = require('../services/logger.service');
const { verifyToken } = require('../middleware/auth.middleware');

// router.use(verifyToken); // Sécurité temporairement désactivée pour le développement

// Récupérer tous les documents "Etat de Besoin"
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        eb.num, eb.date, eb.reference,
        p.designation as projet_nom,
        b.beneficiaire as beneficiaire_nom
      FROM etatbesoin eb
      LEFT JOIN projet p ON eb.projet = p.code_projet -- Supposant que eb.projet contient le code_projet
      LEFT JOIN beneficiaire b ON eb.codbeni = b.codbeni
      ORDER BY eb.num DESC
    `);
    res.json(rows);
  } catch (err) {
    logger.error('❌ Erreur GET besoins :', { error: err.message });
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Récupérer les détails (articles) d'un état de besoin
router.get('/:num/articles', async (req, res) => {
  const { num } = req.params;
  try {
    const { rows } = await pool.query(
      `SELECT aeb.*, a.designation as article_nom 
       FROM artetatbesoin aeb
       JOIN article a ON aeb.codart = a.codart
       WHERE aeb.num = $1`,
      [num]
    );
    res.json(rows);
  } catch (err) {
    logger.error(`❌ Erreur GET articles pour besoin ${num} :`, { error: err.message });
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Vérifier l'état des besoins pour un bénéficiaire et un article
router.get('/status/:codbeni/:codart', async (req, res) => {
  const { codbeni, codart } = req.params;
  try {
    const { rows } = await pool.query(
      `SELECT 
                SUM(qteall) as total_demande,
                SUM(qte_servie) as total_servi
             FROM artetatbesoin
             WHERE codbeni = $1 AND codart = $2`,
      [codbeni, codart]
    );

    const totalDemande = parseFloat(rows[0].total_demande || 0);
    const totalServi = parseFloat(rows[0].total_servi || 0);
    const resteAServir = totalDemande - totalServi;

    res.json({
      codbeni,
      codart,
      totalDemande,
      totalServi,
      resteAServir,
      status: resteAServir > 0 ? 'OUVERT' : 'CLOTURE'
    });
  } catch (err) {
    logger.error(`❌ Erreur GET status besoin ${codbeni}/${codart} :`, { error: err.message });
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// Ajouter un nouvel état de besoin avec ses articles
router.post('/', /* isAdmin, */ async (req, res) => { // Sécurité temporairement désactivée
  const { codbeni, date, projet, reference, articles } = req.body; // `articles` est un tableau d'objets {codart, qteall}
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Insérer le document principal
    const besoinRes = await client.query(
      'INSERT INTO etatbesoin (codbeni, date, projet, reference) VALUES ($1, $2, $3, $4) RETURNING num',
      [codbeni, date, projet, reference]
    );
    const nouveauNumBesoin = besoinRes.rows[0].num;

    // 2. Insérer les articles liés
    if (articles && articles.length > 0) {
      for (const article of articles) {
        await client.query(
          'INSERT INTO artetatbesoin (num, codart, qteall) VALUES ($1, $2, $3)',
          [nouveauNumBesoin, article.codart, article.qteall]
        );
      }
    }

    await client.query('COMMIT');
    logger.info(`Nouveau besoin créé: ID ${nouveauNumBesoin}`);
    res.status(201).json({ num: nouveauNumBesoin, message: 'État de besoin créé avec succès.' });
  } catch (err) {
    await client.query('ROLLBACK');
    logger.error('❌ Erreur POST besoin :', { error: err.message, body: req.body });
    res.status(500).json({ message: 'Erreur serveur' });
  } finally {
    client.release();
  }
});

// Supprimer un état de besoin (supprimera les articles en cascade)
router.delete('/:id', /* isAdmin, */ async (req, res) => { // Sécurité temporairement désactivée
  const id = req.params.id;
  try {
    const { rowCount } = await pool.query('DELETE FROM etatbesoin WHERE num=$1', [id]);
    if (rowCount === 0) {
      return res.status(404).json({ message: "Besoin non trouvé 😕" });
    }
    logger.info(`Besoin supprimé: ${id}`);
    res.json({ message: "Besoin supprimé 🗑️" });
  } catch (err) {
    logger.error(`❌ Erreur DELETE besoin ${id}:`, { error: err.message });
    res.status(500).json({ message: 'Erreur serveur' });
  }
});


module.exports = router;
