const express = require('express');
const router = express.Router();
const { pool } = require('../db'); // Utiliser le pool de connexion centralisé
const { protect } = require('../middleware/authMiddleware');
const { notifyAdmin } = require('../utils/notificationUtils');
const excel = require('exceljs');
const PDFDocument = require('pdfkit');

// GET /api/familles
router.get('/', protect, async (req, res) => {
  const { search = '', sort = 'codfam', order = 'asc' } = req.query;
  const validSortColumns = ['codfam', 'famille', 'lot_emplacement'];
  const validOrder = ['asc', 'desc'];

  const sortColumn = validSortColumns.includes(sort) ? sort : 'codfam';
  const sortOrder = validOrder.includes(order) ? order : 'asc';

  try {
    let query = 'SELECT f.codfam, f.famille, f.codclas, l.emplacement as lot_emplacement FROM famille f LEFT JOIN lots l ON f.codclas = l.id';
    const params = [];

    if (search) {
      query += ' WHERE f.famille ILIKE $1 OR l.emplacement ILIKE $1';
      params.push(`%${search}%`);
    }

    if (sortColumn === 'lot_emplacement') {
      query += ` ORDER BY l.emplacement ${sortOrder.toUpperCase()}`;
    } else {
      query += ` ORDER BY f."${sortColumn}" ${sortOrder.toUpperCase()}`;
    }

    const result = await pool.query(query, params);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Erreur récupération familles:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des familles'
    });
  }
});

// POST /api/familles - Créer une nouvelle famille
router.post('/', protect, async (req, res) => {
  const { famille, codclas } = req.body;

  if (!famille || famille.trim() === '') {
    return res.status(400).json({ success: false, message: 'Le nom de la famille est obligatoire.' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO famille (famille, codclas) VALUES ($1, $2) RETURNING *',
      [famille, codclas ? parseInt(codclas, 10) : null]
    );

    // --- AJOUT DE LA NOTIFICATION ---
    const message = `${req.user.nom_complet} a ajouté la famille : ${famille}`;
    await notifyAdmin(req, message, 'success');

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('❌ Erreur création famille:', error);
    res.status(500).json({ success: false, message: 'Erreur lors de la création de la famille.' });
  }
});

// PUT /api/familles/:id - Modifier une famille
router.put('/:id', protect, async (req, res) => {
  const { id } = req.params;
  const { famille, codclas } = req.body;

  if (!famille || famille.trim() === '') {
    return res.status(400).json({ success: false, message: 'Le nom de la famille est obligatoire.' });
  }

  try {
    const result = await pool.query(
      'UPDATE famille SET famille = $1, codclas = $2 WHERE codfam = $3 RETURNING *',
      [famille, codclas ? parseInt(codclas, 10) : null, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Famille non trouvée.' });
    }

    // --- AJOUT DE LA NOTIFICATION ---
    const message = `${req.user.nom_complet} a modifié la famille en : ${famille}`;
    await notifyAdmin(req, message, 'info');

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(`❌ Erreur modification famille ${id}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

// DELETE /api/familles/:id - Supprimer une famille
router.delete('/:id', protect, async (req, res) => {
  const { id } = req.params;
  try {
    // On récupère le nom de la famille avant de la supprimer pour la notification
    const familleInfo = await pool.query('SELECT famille FROM famille WHERE codfam = $1', [id]);
    const nomFamille = familleInfo.rows.length > 0 ? familleInfo.rows[0].famille : `ID ${id}`;

    // --- AJOUT DE LA NOTIFICATION ---
    const message = `${req.user.nom_complet} a supprimé la famille : ${nomFamille}`;
    await notifyAdmin(req, message, 'warning');

    const result = await pool.query('DELETE FROM famille WHERE codfam = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Famille non trouvée.' });
    }
    res.json({ success: true, message: 'Famille supprimée avec succès.' });
  } catch (error) {
    console.error(`❌ Erreur suppression famille ${id}:`, error);
    if (error.code === '23503') { // Violation de clé étrangère
      return res.status(400).json({ success: false, message: 'Impossible de supprimer cette famille, car elle est utilisée par un ou plusieurs articles.' });
    }
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});


// GET /api/familles/export-excel
router.get('/export-excel', protect, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM famille ORDER BY codfam');
    const workbook = new excel.Workbook();
    const worksheet = workbook.addWorksheet('Familles');

    worksheet.columns = [
      { header: 'Code', key: 'codfam', width: 10 },
      { header: 'Famille', key: 'famille', width: 30 },
    ];

    worksheet.addRows(rows);

    // --- AJOUT DE LA NOTIFICATION D'EXPORT ---
    const message = `${req.user.nom_complet} a exporté la liste des familles en Excel.`;
    await notifyAdmin(req, message, 'info');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="familles.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('❌ Erreur export Excel familles:', error);
    res.status(500).send('Erreur serveur');
  }
});

// GET /api/familles/export-pdf
router.get('/export-pdf', protect, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM famille ORDER BY codfam');
    const doc = new PDFDocument({ margin: 30, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="familles.pdf"');
    doc.pipe(res);

    // --- AJOUT DE LA NOTIFICATION D'EXPORT ---
    const message = `${req.user.nom_complet} a exporté la liste des familles en PDF.`;
    await notifyAdmin(req, message, 'info');

    doc.fontSize(20).text('Liste des Familles', { align: 'center' });
    doc.moveDown();

    const tableTop = doc.y;
    const row = (y, items, isHeader = false) => {
      doc.font(isHeader ? 'Helvetica-Bold' : 'Helvetica').fontSize(10);
      doc.text(items[0], 50, y, { width: 100 });
      doc.text(items[1], 150, y, { width: 400 });
    };

    row(tableTop, ['Code', 'Famille'], true);
    doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();

    let y = tableTop + 25;
    for (const item of rows) {
      row(y, [item.codfam, item.famille]);
      y += 20;
      if (y > 750) {
        doc.addPage();
        y = 50;
      }
    }

    doc.end();
  } catch (error) {
    console.error('❌ Erreur export PDF familles:', error);
    res.status(500).send('Erreur serveur');
  }
});

module.exports = router;
