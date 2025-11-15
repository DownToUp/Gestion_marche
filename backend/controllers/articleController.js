const { pool } = require('../db');
const { notifyAdmin } = require('../utils/notificationUtils');
const excel = require('exceljs');
const PDFDocument = require('pdfkit');

exports.getAllArticles = async (req, res) => {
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
};

exports.createArticle = async (req, res) => {
  const { designation, codfam, unite, pu } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO article (designation, codfam, unite, pu) VALUES ($1, $2, $3, $4) RETURNING *',
      [designation, codfam ? parseInt(codfam, 10) : null, unite ? parseInt(unite, 10) : null, pu ? parseFloat(pu) : null]
    );

    const newArticle = result.rows[0];
    const message = `${req.user.nom_complet} a ajouté un nouvel article : ${designation}`;
    await notifyAdmin(req, message, 'success', `/gestion-base/articles/${newArticle.codart}`);

    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Erreur lors de la création de l\'article:', error);
    res.status(500).json({ success: false, message: 'Erreur lors de la création de l\'article' });
  }
};

exports.updateArticle = async (req, res) => {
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

    const message = `${req.user.nom_complet} a modifié l'article : ${designation}`;
    await notifyAdmin(req, message, 'info', `/gestion-base/articles`);

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(`❌ Erreur lors de la modification de l'article ${id}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

exports.deleteArticle = async (req, res) => {
  const { id } = req.params;

  try {
    const articleInfo = await pool.query('SELECT designation FROM article WHERE codart = $1', [id]);
    const nomArticle = articleInfo.rows.length > 0 ? articleInfo.rows[0].designation : `ID ${id}`;

    const result = await pool.query('DELETE FROM article WHERE codart = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Article non trouvé.' });
    }

    const message = `${req.user.nom_complet} a supprimé l'article : ${nomArticle}`;
    await notifyAdmin(req, message, 'warning');

    res.json({ success: true, message: 'Article supprimé avec succès.' });
  } catch (error) {
    console.error(`❌ Erreur lors de la suppression de l'article ${id}:`, error);
    if (error.code === '23503') {
      return res.status(400).json({ success: false, message: 'Impossible de supprimer cet article, car il est utilisé ailleurs (bons de commande, etc.).' });
    }
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

exports.exportExcel = async (req, res) => {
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

    const message = `${req.user.nom_complet} a exporté la liste des articles en Excel.`;
    await notifyAdmin(req, message, 'info');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="articles.xlsx"');

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error('❌ Erreur lors de l\'export Excel des articles:', error);
    res.status(500).send('Erreur serveur lors de l\'exportation');
  }
};

exports.exportPdf = async (req, res) => {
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

    const message = `${req.user.nom_complet} a exporté la liste des articles en PDF.`;
    await notifyAdmin(req, message, 'info');

    doc.fontSize(20).text('Liste des Articles', { align: 'center' });
    doc.moveDown();

    // ... (logique de création du tableau PDF)

    doc.end();
  } catch (error) {
    console.error('❌ Erreur lors de l\'export PDF des articles:', error);
    res.status(500).send('Erreur serveur lors de l\'exportation');
  }
};