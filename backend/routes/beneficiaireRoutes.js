const express = require('express');
const router = express.Router();
const { pool } = require('../db'); // Utiliser le pool de connexion centralisé
const excel = require('exceljs');
const PDFDocument = require('pdfkit');
const { protect } = require('../middleware/authMiddleware'); 
const { notifyAdmin } = require('../utils/notificationUtils');

// GET /api/beneficiaires
router.get('/', protect, async (req, res) => {
  const { search = '', sort = 'codbeni', order = 'asc' } = req.query;
  const validSortColumns = ['codbeni', 'beneficiaire'];
  const validOrder = ['asc', 'desc'];

  const sortColumn = validSortColumns.includes(sort) ? sort : 'codbeni';
  const sortOrder = validOrder.includes(order) ? order : 'asc';

  try {
    let query = 'SELECT * FROM beneficiaire';
    const params = [];

    if (search) {
      query += ` WHERE beneficiaire ILIKE $1`;
      params.push(`%${search}%`);
    }

    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    const result = await pool.query(query, params);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Erreur récupération bénéficiaires:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des bénéficiaires.'
    });
  }
});

// POST /api/beneficiaires - Créer un nouveau bénéficiaire
router.post('/', protect, async (req, res) => {
  try {
    const { beneficiaire } = req.body; // Utiliser 'beneficiaire' comme dans le formulaire
    
    console.log('👥 Données reçues pour nouveau bénéficiaire:', req.body);
    
    if (!beneficiaire || beneficiaire.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Le nom du bénéficiaire est obligatoire'
      });
    }

    const query = `
      INSERT INTO beneficiaire (beneficiaire) 
      VALUES ($1) 
      RETURNING *
    `;
    const result = await pool.query(query, [beneficiaire]);
    
    console.log('✅ Bénéficiaire créé avec succès:', result.rows[0]);
    
    // --- AJOUT DE LA NOTIFICATION ---
    const message = `${req.user.nom_complet} a ajouté le bénéficiaire : ${beneficiaire}`;
    await notifyAdmin(req, message, 'success', `/gestion-base/beneficiaires`);

    res.status(201).json({
      success: true,
      message: 'Bénéficiaire créé avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Erreur création bénéficiaire:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du bénéficiaire',
      error: error.message
    });
  }
});

// PUT /api/beneficiaires/:id - Modifier un bénéficiaire
router.put('/:id', protect, async (req, res) => {
  const { id } = req.params;
  const { beneficiaire } = req.body;

  if (!beneficiaire || beneficiaire.trim() === '') {
    return res.status(400).json({ success: false, message: 'Le nom du bénéficiaire est obligatoire.' });
  }

  try {
    const result = await pool.query(
      `UPDATE beneficiaire SET beneficiaire = $1 WHERE codbeni = $2 RETURNING *`,
      [beneficiaire, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Bénéficiaire non trouvé.' });
    }

    // --- AJOUT DE LA NOTIFICATION ---
    const message = `${req.user.nom_complet} a modifié le bénéficiaire : ${beneficiaire}`;
    await notifyAdmin(req, message, 'info', `/gestion-base/beneficiaires`);

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(`❌ Erreur lors de la modification du bénéficiaire ${id}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

// DELETE /api/beneficiaires/:id - Supprimer un bénéficiaire
router.delete('/:id', protect, async (req, res) => {
  const { id } = req.params;

  try {
    const beneficiaireInfo = await pool.query('SELECT beneficiaire FROM beneficiaire WHERE codbeni = $1', [id]);
    const nomBeneficiaire = beneficiaireInfo.rows.length > 0 ? beneficiaireInfo.rows[0].beneficiaire : `ID ${id}`;

    const result = await pool.query('DELETE FROM beneficiaire WHERE codbeni = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Bénéficiaire non trouvé.' });
    }

    // --- AJOUT DE LA NOTIFICATION ---
    const message = `${req.user.nom_complet} a supprimé le bénéficiaire : ${nomBeneficiaire}`;
    await notifyAdmin(req, message, 'warning');

    res.json({ success: true, message: 'Bénéficiaire supprimé avec succès.' });
  } catch (error) {
    console.error(`❌ Erreur lors de la suppression du bénéficiaire ${id}:`, error);
    if (error.code === '23503') { // Violation de clé étrangère
      return res.status(400).json({ success: false, message: 'Impossible de supprimer ce bénéficiaire, car il est utilisé ailleurs (projets, etc.).' });
    }
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

// GET /api/beneficiaires/export-excel - Exporter la liste en Excel
router.get('/export-excel', protect, async (req, res) => {
  const { search = '' } = req.query;
  try {
    let query = 'SELECT * FROM beneficiaire';
    const params = [];

    if (search) {
      query += ` WHERE beneficiaire ILIKE $1`;
      params.push(`%${search}%`);
    }

    query += ' ORDER BY codbeni';

    const { rows } = await pool.query(query, params);
    const workbook = new excel.Workbook();
    const worksheet = workbook.addWorksheet('Bénéficiaires');

    worksheet.columns = [
      { header: 'Code', key: 'codbeni', width: 10 },
      { header: 'Nom du Bénéficiaire', key: 'beneficiaire', width: 40 },
    ];

    worksheet.addRows(rows);

    // --- AJOUT DE LA NOTIFICATION D'EXPORT ---
    const message = `${req.user.nom_complet} a exporté la liste des bénéficiaires en Excel.`;
    await notifyAdmin(req, message, 'info');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="beneficiaires.xlsx"');

    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error('❌ Erreur lors de l\'export Excel des bénéficiaires:', error);
    res.status(500).send('Erreur serveur lors de l\'exportation');
  }
});

// GET /api/beneficiaires/export-pdf - Exporter la liste en PDF
router.get('/export-pdf', protect, async (req, res) => {
  const { search = '' } = req.query;
  try {
    let query = 'SELECT * FROM beneficiaire';
    const params = [];

    if (search) {
      query += ` WHERE beneficiaire ILIKE $1`;
      params.push(`%${search}%`);
    }

    query += ' ORDER BY codbeni';

    const { rows } = await pool.query(query, params);
    const doc = new PDFDocument({ margin: 30, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="beneficiaires.pdf"');

    doc.pipe(res);

    // --- AJOUT DE LA NOTIFICATION D'EXPORT ---
    const message = `${req.user.nom_complet} a exporté la liste des bénéficiaires en PDF.`;
    await notifyAdmin(req, message, 'info');

    // En-tête du document
    doc.fontSize(20).text('Liste des Bénéficiaires', { align: 'center' });
    doc.moveDown();

    // Fonction pour dessiner une ligne du tableau
    const drawRow = (y, items, isHeader = false) => {
      const x = 30;
      doc.font(isHeader ? 'Helvetica-Bold' : 'Helvetica').fontSize(10);
      doc.text(items[0], x, y, { width: 100, align: 'left' });
      doc.text(items[1], x + 100, y, { width: 400, align: 'left' });
    };

    // En-têtes du tableau
    const tableTop = doc.y;
    drawRow(tableTop, ['Code', 'Nom du Bénéficiaire'], true);
    doc.moveTo(30, tableTop + 15).lineTo(565, tableTop + 15).stroke();

    let y = tableTop + 20;
    for (const beneficiaire of rows) {
      const items = [`BEN${beneficiaire.codbeni}`, beneficiaire.beneficiaire];
      drawRow(y, items);
      y += 20;
      if (y > 750) { // Nouvelle page si on atteint le bas
        doc.addPage();
        y = 30;
      }
    }

    doc.end();
  } catch (error) {
    console.error('❌ Erreur lors de l\'export PDF des bénéficiaires:', error);
    res.status(500).send('Erreur serveur lors de l\'exportation');
  }
});

module.exports = router;