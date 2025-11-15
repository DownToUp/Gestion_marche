const express = require('express');
const router = express.Router();
const { pool } = require('../db'); // Utiliser le pool de connexion centralisé
const excel = require('exceljs');
const PDFDocument = require('pdfkit');
const { notifyAdmin } = require('../utils/notificationUtils');
// const { protect } = require('../middleware/authMiddleware'); // Temporairement désactivé

// GET /api/articles - Récupérer tous les articles
router.get('/', async (req, res) => {
  const { search = '', sort = 'codart', order = 'asc' } = req.query;
  const validSortColumns = ['codart', 'designation', 'famille', 'unite_designation', 'pu'];
  const validOrder = ['asc', 'desc'];

  const sortColumn = validSortColumns.includes(sort) ? sort : 'codart';
  const sortOrder = validOrder.includes(order) ? order : 'asc';

  try {
    let query = `
      SELECT a.*, f.famille, u.designation as unite_designation 
      FROM article a 
      LEFT JOIN famille f ON a.codfam = f.codfam
      LEFT JOIN unite u ON a.unite = u.codunitee
    `;
    const params = [];

    if (search) {
      query += ` WHERE a.designation ILIKE $1 OR f.famille ILIKE $1`;
      params.push(`%${search}%`);
    }

    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    const result = await pool.query(query, params);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Erreur récupération articles:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des articles'
    });
  }
});

// POST /api/articles - Créer un nouvel article (Route maintenant protégée)
router.post('/', async (req, res) => {
  const { designation, codfam, unite, pu } = req.body;
  try {
    // La colonne `codart` est SERIAL et auto-générée, on ne l'inclut pas dans l'INSERT.
    // On s'assure que les clés étrangères et les nombres sont bien des nombres en utilisant parseInt/parseFloat.
    const result = await pool.query(
      'INSERT INTO article (designation, codfam, unite, pu) VALUES ($1, $2, $3, $4) RETURNING *',
      [designation, codfam ? parseInt(codfam, 10) : null, unite ? parseInt(unite, 10) : null, pu ? parseFloat(pu) : null]
    );

    // --- AJOUT DE LA NOTIFICATION PERSONNALISÉE ---
    const newArticle = result.rows[0];
    // const message = `Un nouvel article a été ajouté : ${designation}`;
    // await notifyAdmin(req, message, 'success', `/gestion-base/articles/${newArticle.codart}`);

    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Erreur lors de la création de l\'article:', error);
    res.status(500).json({ success: false, message: 'Erreur lors de la création de l\'article' });
  }
});

// PUT /api/articles/:id - Modifier un article
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { designation, codfam, unite, pu } = req.body;

  try {
    const result = await pool.query(
      `UPDATE article 
       SET designation = $1, codfam = $2, unite = $3, pu = $4 
       WHERE codart = $5 RETURNING *`,
      [designation, codfam ? parseInt(codfam, 10) : null, unite ? parseInt(unite, 10) : null, pu ? parseFloat(pu) : null, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Article non trouvé.' });
    }

    // --- AJOUT DE LA NOTIFICATION ---
    // const message = `L'article a été modifié : ${designation}`;
    // await notifyAdmin(req, message, 'info', `/gestion-base/articles`);

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(`❌ Erreur lors de la modification de l'article ${id}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

// DELETE /api/articles/:id - Supprimer un article
router.delete('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // On récupère le nom de l'article avant de le supprimer pour la notification
    const articleInfo = await pool.query('SELECT designation FROM article WHERE codart = $1', [id]);
    const nomArticle = articleInfo.rows.length > 0 ? articleInfo.rows[0].designation : `ID ${id}`;

    const result = await pool.query('DELETE FROM article WHERE codart = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Article non trouvé.' });
    }

    // --- AJOUT DE LA NOTIFICATION ---
    // const message = `L'article a été supprimé : ${nomArticle}`;
    // await notifyAdmin(req, message, 'warning');

    res.json({ success: true, message: 'Article supprimé avec succès.' });
  } catch (error) {
    console.error(`❌ Erreur lors de la suppression de l'article ${id}:`, error);
    if (error.code === '23503') { // Violation de clé étrangère
      return res.status(400).json({ success: false, message: 'Impossible de supprimer cet article, car il est utilisé ailleurs (bons de commande, etc.).' });
    }
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

// GET /api/articles/export-excel - Exporter la liste des articles en Excel
router.get('/export-excel', async (req, res) => {
  try {
    const query = `
      SELECT a.codart, a.designation, f.famille, u.designation as unite, a.pu
      FROM article a
      LEFT JOIN famille f ON a.codfam = f.codfam
      LEFT JOIN unite u ON a.unite = u.codunitee
      ORDER BY a.codart
    `;
    const { rows } = await pool.query(query);

    const workbook = new excel.Workbook();
    const worksheet = workbook.addWorksheet('Articles');

    worksheet.columns = [
      { header: 'Code', key: 'codart', width: 10 },
      { header: 'Désignation', key: 'designation', width: 40 },
      { header: 'Famille', key: 'famille', width: 20 },
      { header: 'Unité', key: 'unite', width: 15 },
      { header: 'Prix Unitaire (TND)', key: 'pu', width: 20, style: { numFmt: '#,##0.00 "TND"' } },
    ];

    worksheet.addRows(rows);

    // --- AJOUT DE LA NOTIFICATION D'EXPORT ---
    // const message = `La liste des articles a été exportée en Excel.`;
    // await notifyAdmin(req, message, 'info');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="articles.xlsx"');

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error('❌ Erreur lors de l\'export Excel des articles:', error);
    res.status(500).send('Erreur serveur lors de l\'exportation');
  }
});

// GET /api/articles/export-pdf - Exporter la liste des articles en PDF
router.get('/export-pdf', async (req, res) => {
  try {
    const query = `
      SELECT a.codart, a.designation, f.famille, u.designation as unite, a.pu
      FROM article a
      LEFT JOIN famille f ON a.codfam = f.codfam
      LEFT JOIN unite u ON a.unite = u.codunitee
      ORDER BY a.codart
    `;
    const { rows } = await pool.query(query);

    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="articles.pdf"');

    doc.pipe(res);

    // --- AJOUT DE LA NOTIFICATION D'EXPORT ---
    // const message = `La liste des articles a été exportée en PDF.`;
    // await notifyAdmin(req, message, 'info');

    // En-tête du document
    doc.fontSize(20).text('Liste des Articles', { align: 'center' });
    doc.moveDown();

    // Fonction pour dessiner une ligne du tableau
    const drawRow = (y, items, isHeader = false) => {
      const x = 30;
      doc.font(isHeader ? 'Helvetica-Bold' : 'Helvetica').fontSize(10);
      doc.text(items[0], x, y, { width: 50 });
      doc.text(items[1], x + 50, y, { width: 250 });
      doc.text(items[2], x + 300, y, { width: 150 });
      doc.text(items[3], x + 450, y, { width: 150 });
      doc.text(items[4], x + 600, y, { width: 100, align: 'right' });
    };

    // En-têtes du tableau
    const tableTop = doc.y;
    drawRow(tableTop, ['Code', 'Désignation', 'Famille', 'Unité', 'Prix (TND)'], true);
    doc.moveTo(30, tableTop + 15).lineTo(750, tableTop + 15).stroke();

    let y = tableTop + 20;
    for (const article of rows) {
      const items = [`ART${article.codart}`, article.designation, article.famille || '-', article.unite || '-', article.pu ? `${parseFloat(article.pu).toFixed(2)}` : '-'];
      drawRow(y, items);
      y += 20;
    }

    doc.end();
  } catch (error) {
    console.error('❌ Erreur lors de l\'export PDF des articles:', error);
    res.status(500).send('Erreur serveur lors de l\'exportation');
  }
});

module.exports = router;