const pool = require('../config/db');
const logger = require('../services/logger.service');
const { broadcast } = require('../services/notification.service');

/**
 * Génère un préfixe de 2 lettres à partir d'un nom de famille.
 */
const generatePrefix = (name) => {
  if (!name) return 'XX';
  const ignoredWords = ['DE', 'LA', 'LES', 'D\'', 'AU', 'AUX'];
  const words = name.trim().toUpperCase().split(' ')
    .filter(word => !ignoredWords.includes(word));

  if (words.length >= 2) {
    return words[0].charAt(0) + words[1].charAt(0);
  }
  if (words.length === 1 && words[0].length >= 2) {
    return words[0].substring(0, 2);
  }
  return name.substring(0, 2).toUpperCase();
};

/**
 * Crée un nouvel article avec un codart généré automatiquement.
 */
exports.createArticle = async (req, res) => {
  const { designation, codfam, unite, pu } = req.body;

  if (!designation || !codfam) {
    return res.status(400).json({ error: 'La désignation et la famille sont requises.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const familleRes = await client.query('SELECT famille FROM famille WHERE codfam = $1', [codfam]);
    if (familleRes.rows.length === 0) {
      throw new Error('Famille non trouvée.');
    }
    const prefix = generatePrefix(familleRes.rows[0].famille);

    const lastCodartRes = await client.query(
      "SELECT codart FROM article WHERE codart LIKE $1 ORDER BY codart DESC LIMIT 1",
      [`${prefix}%`]
    );

    let nextSeq = 1;
    if (lastCodartRes.rows.length > 0) {
      const lastCodart = lastCodartRes.rows[0].codart;
      const lastSeq = parseInt(lastCodart.substring(prefix.length), 10);
      if (!isNaN(lastSeq)) {
        nextSeq = lastSeq + 1;
      }
    }

    const newCodart = `${prefix}${String(nextSeq).padStart(3, '0')}`;

    const insertQuery = `
      INSERT INTO article (codart, designation, codfam, unite, pu) 
      VALUES ($1, $2, $3, $4, $5) 
      RETURNING *
    `;
    const values = [newCodart, designation, codfam, unite || null, pu];
    const articleRes = await client.query(insertQuery, values);

    await client.query('COMMIT');

    const nouvelArticle = articleRes.rows[0];
    logger.info('Nouvel article créé', { article: nouvelArticle, user: req.user?.login });

    if (broadcast) {
      broadcast({
        type: 'ARTICLE_ADDED',
        message: `Nouvel article ajouté : ${nouvelArticle.designation}`,
        payload: nouvelArticle,
      });
    }

    res.status(201).json(nouvelArticle);

  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Erreur lors de la création de l\'article', { error: error.message, body: req.body });
    if (error.message === 'Famille non trouvée.') {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Erreur serveur.' });
  } finally {
    client.release();
  }
};

/**
 * Récupérer tous les articles avec les détails de la famille et de l'unité.
 */
exports.getAllArticles = async (req, res) => {
  const { search, codfam } = req.query;
  try {
    let query = `
      SELECT a.codart, a.designation, a.pu, a.unite as code_unite, f.codfam, f.famille, u.designation as unite_designation
      FROM article a
      LEFT JOIN famille f ON a.codfam = f.codfam
      LEFT JOIN unite u ON a.unite = u.codunitee
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      query += ` AND (a.designation ILIKE $${paramCount} OR a.codart ILIKE $${paramCount} OR f.famille ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }

    if (codfam) {
      paramCount++;
      query += ` AND a.codfam = $${paramCount}`;
      params.push(codfam);
    }

    query += ` ORDER BY a.codart`;

    const { rows } = await pool.query(query, params);
    res.status(200).json(rows);
  } catch (error) {
    logger.error('Erreur lors de la récupération des articles', { error: error.message });
    res.status(500).json({ error: 'Erreur serveur.' });
  }
};

/**
 * Récupérer un article par son ID (codart).
 */
exports.getArticleById = async (req, res) => {
  const { id } = req.params;
  try {
    const query = `
      SELECT a.codart, a.designation, a.pu, a.unite as code_unite, f.codfam, f.famille, u.designation as unite_designation
      FROM article a
      LEFT JOIN famille f ON a.codfam = f.codfam
      LEFT JOIN unite u ON a.unite = u.codunitee
      WHERE a.codart = $1
    `;
    const { rows } = await pool.query(query, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Article non trouvé.' });
    }
    res.status(200).json(rows[0]);
  } catch (error) {
    logger.error(`Erreur lors de la récupération de l\'article ${id}`, { error: error.message });
    res.status(500).json({ error: 'Erreur serveur.' });
  }
};

/**
 * Mettre à jour un article. Le codart ne peut pas être modifié.
 */
exports.updateArticle = async (req, res) => {
  const { id } = req.params;
  const { designation, codfam, unite, pu } = req.body;

  if (!designation || !codfam) {
    return res.status(400).json({ error: 'La désignation et la famille sont requises.' });
  }

  try {
    const query = `
      UPDATE article 
      SET designation = $1, codfam = $2, unite = $3, pu = $4
      WHERE codart = $5
      RETURNING *
    `;
    const { rows, rowCount } = await pool.query(query, [designation, codfam, unite || null, pu, id]);

    if (rowCount === 0) {
      return res.status(404).json({ error: 'Article non trouvé.' });
    }

    const articleModifie = rows[0];
    logger.info(`Article ${id} mis à jour`, { article: articleModifie, user: req.user?.login });

    if (broadcast) {
      broadcast({
        type: 'ARTICLE_UPDATED',
        message: `L'article ${id} a été modifié.`,
        payload: articleModifie,
      });
    }

    res.status(200).json(articleModifie);
  } catch (error) {
    logger.error(`Erreur lors de la mise à jour de l\'article ${id}`, { error: error.message, body: req.body });
    res.status(500).json({ error: 'Erreur serveur.' });
  }
};

/**
 * Supprimer un article.
 */
exports.deleteArticle = async (req, res) => {
  const { id } = req.params;
  try {
    const { rowCount } = await pool.query('DELETE FROM article WHERE codart = $1', [id]);
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Article non trouvé.' });
    }

    logger.info(`Article ${id} supprimé`, { user: req.user?.login });

    if (broadcast) {
      broadcast({
        type: 'ARTICLE_DELETED',
        message: `L'article ${id} a été supprimé.`,
        payload: { codart: id },
      });
    }

    res.status(204).send();
  } catch (error) {
    logger.error(`Erreur lors de la suppression de l\'article ${id}`, { error: error.message });
    res.status(500).json({ error: 'Erreur serveur.' });
  }
};

/**
 * Export to Excel
 */
exports.exportToExcel = async (req, res) => {
  try {
    const { exportToExcel } = require('../utils/excel-export');

    const query = `
      SELECT a.codart, a.designation, a.pu, f.famille, u.designation as unite
      FROM article a
      LEFT JOIN famille f ON a.codfam = f.codfam
      LEFT JOIN unite u ON a.unite = u.codunitee
      ORDER BY a.codart
    `;
    const { rows } = await pool.query(query);

    // Format data for export
    const formattedRows = rows.map(row => ({
      ...row,
      pu: row.pu ? parseFloat(row.pu).toFixed(3) : '0.000'
    }));

    const columns = [
      { header: 'Code Article', key: 'codart', width: 15 },
      { header: 'Désignation', key: 'designation', width: 40 },
      { header: 'Famille', key: 'famille', width: 30 },
      { header: 'Unité', key: 'unite', width: 15 },
      { header: 'Prix Unitaire (TND)', key: 'pu', width: 20 }
    ];

    const buffer = await exportToExcel(formattedRows, columns, 'Articles', 'articles');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=articles.xlsx');
    res.send(buffer);
  } catch (err) {
    logger.error('Erreur export Excel articles:', { error: err.message });
    res.status(500).json({ error: 'Erreur lors de l\'export Excel' });
  }
};

/**
 * Export to PDF
 */
exports.exportToPDF = async (req, res) => {
  try {
    const { exportToPDF } = require('../utils/pdf-export');

    const query = `
      SELECT a.codart, a.designation, a.pu, f.famille, u.designation as unite
      FROM article a
      LEFT JOIN famille f ON a.codfam = f.codfam
      LEFT JOIN unite u ON a.unite = u.codunitee
      ORDER BY a.codart
    `;
    const { rows } = await pool.query(query);

    // Format data for export
    const formattedRows = rows.map(row => ({
      ...row,
      pu: row.pu ? `${parseFloat(row.pu).toFixed(3)} TND` : '0.000 TND'
    }));

    const columns = [
      { header: 'Code', dataKey: 'codart' },
      { header: 'Désignation', dataKey: 'designation' },
      { header: 'Famille', dataKey: 'famille' },
      { header: 'Unité', dataKey: 'unite' },
      { header: 'Prix', dataKey: 'pu' }
    ];

    const buffer = exportToPDF(formattedRows, columns, 'Liste des Articles', 'articles');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=articles.pdf');
    res.send(buffer);
  } catch (err) {
    logger.error('Erreur export PDF articles:', { error: err.message });
    res.status(500).json({ error: 'Erreur lors de l\'export PDF' });
  }
};

