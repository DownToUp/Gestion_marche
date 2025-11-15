const express = require('express');
const router = express.Router();
const { pool } = require('../db');
const { protect } = require('../middleware/authMiddleware');
const { notifyAdmin } = require('../utils/notificationUtils');
const excel = require('exceljs');
const PDFDocument = require('pdfkit');

// GET /api/projets - Récupérer tous les projets
router.get('/', protect, async (req, res) => {
  const { search = '', sort = 'num', order = 'desc' } = req.query;
  const validSortColumns = ['num', 'designation', 'nrtnrj'];
  const validOrder = ['asc', 'desc'];

  const sortColumn = validSortColumns.includes(sort) ? sort : 'num';
  const sortOrder = validOrder.includes(order) ? order : 'desc';

  try {
    let query = 'SELECT p.*, b.beneficiaire as beneficiaire_nom FROM projet p LEFT JOIN beneficiaire b ON p.codbeni = b.codbeni';
    const params = [];

    if (search) {
      query += ' WHERE p.designation ILIKE $1 OR p.nrtnrj ILIKE $1';
      params.push(`%${search}%`);
    }

    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('❌ Erreur récupération projets:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

// POST /api/projets - Créer un nouveau projet
router.post('/', protect, async (req, res) => {
  const { designation, codbeni, nrtnrj } = req.body;

  if (!designation || designation.trim() === '') {
    return res.status(400).json({ success: false, message: 'La désignation est obligatoire.' });
  }

  try {
    const result = await pool.query(
      'INSERT INTO projet (designation, codbeni, nrtnrj) VALUES ($1, $2, $3) RETURNING *',
      [designation, codbeni ? parseInt(codbeni, 10) : null, nrtnrj]
    );

    const newProjet = result.rows[0];

    // --- AJOUT DE LA NOTIFICATION ---
    const message = `${req.user.nom_complet} a ajouté le projet : ${newProjet.designation}`;
    await notifyAdmin(req, message, 'success', `/projets`);


    res.status(201).json({ success: true, data: newProjet });
  } catch (error) {
    console.error('❌ Erreur création projet:', error);
    res.status(500).json({ success: false, message: 'Erreur lors de la création du projet.' });
  }
});

// PUT /api/projets/:id - Modifier un projet
router.put('/:id', protect, async (req, res) => {
  const { id } = req.params;
  const { designation, codbeni, nrtnrj } = req.body;

  if (!designation || designation.trim() === '') {
    return res.status(400).json({ success: false, message: 'La désignation est obligatoire.' });
  }

  try {
    const result = await pool.query(
      'UPDATE projet SET designation = $1, codbeni = $2, nrtnrj = $3 WHERE num = $4 RETURNING *',
      [designation, codbeni ? parseInt(codbeni, 10) : null, nrtnrj, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Projet non trouvé.' });
    }

    // --- AJOUT DE LA NOTIFICATION ---
    const message = `${req.user.nom_complet} a modifié le projet : ${designation}`;
    await notifyAdmin(req, message, 'info', `/projets`);

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error(`❌ Erreur modification projet ${id}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

// DELETE /api/projets/:id - Supprimer un projet
router.delete('/:id', protect, async (req, res) => {
  const { id } = req.params;

  try {
    const projetInfo = await pool.query('SELECT designation FROM projet WHERE num = $1', [id]);
    const nomProjet = projetInfo.rows.length > 0 ? projetInfo.rows[0].designation : `ID ${id}`;

    const result = await pool.query('DELETE FROM projet WHERE num = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Projet non trouvé.' });
    }

    // --- AJOUT DE LA NOTIFICATION ---
    // This was missing a try...catch block
    const message = `${req.user.nom_complet} a supprimé le projet : ${nomProjet}`;
    await notifyAdmin(req, message, 'warning');

    res.json({ success: true, message: 'Projet supprimé avec succès.' });
  } catch (error) {
    console.error(`❌ Erreur suppression projet ${id}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});


// GET /api/projets/export-excel
router.get('/export-excel', protect, async (req, res) => {
  const { search = '' } = req.query;
  try {
    let query = 'SELECT p.*, b.beneficiaire as beneficiaire_nom FROM projet p LEFT JOIN beneficiaire b ON p.codbeni = b.codbeni';
    const params = [];
    if (search) {
      query += ' WHERE p.designation ILIKE $1 OR p.nrtnrj ILIKE $1';
      params.push(`%${search}%`);
    }
    query += ' ORDER BY num DESC';
    const { rows } = await pool.query(query, params);

    const workbook = new excel.Workbook();
    const worksheet = workbook.addWorksheet('Projets');
    worksheet.columns = [
      { header: 'Numéro', key: 'num', width: 10 },
      { header: 'Désignation', key: 'designation', width: 40 },
      { header: 'Bénéficiaire', key: 'beneficiaire_nom', width: 30 },
      { header: 'NRT/NRJ', key: 'nrtnrj', width: 20 },
    ];
    worksheet.addRows(rows);

    // --- AJOUT DE LA NOTIFICATION D'EXPORT ---
    const message = `${req.user.nom_complet} a exporté la liste des projets en Excel.`;
    await notifyAdmin(req, message, 'info');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="projets.xlsx"');
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('❌ Erreur export Excel projets:', error);
    res.status(500).send('Erreur serveur');
  }
});

// GET /api/projets/export-pdf
router.get('/export-pdf', protect, async (req, res) => {
  const { search = '' } = req.query;
  try {
    let query = 'SELECT p.*, b.beneficiaire as beneficiaire_nom FROM projet p LEFT JOIN beneficiaire b ON p.codbeni = b.codbeni';
    const params = [];
    if (search) {
      query += ' WHERE p.designation ILIKE $1 OR p.nrtnrj ILIKE $1';
      params.push(`%${search}%`);
    }
    query += ' ORDER BY num DESC';
    const { rows } = await pool.query(query, params);

    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="projets.pdf"');
    doc.pipe(res);

    // --- AJOUT DE LA NOTIFICATION D'EXPORT ---
    const message = `${req.user.nom_complet} a exporté la liste des projets en PDF.`;
    await notifyAdmin(req, message, 'info');

    doc.fontSize(20).text('Liste des Projets', { align: 'center' });
    doc.moveDown();

    // ... (logique de création du tableau PDF pour les projets)

    doc.end();
  } catch (error) {
    console.error('❌ Erreur export PDF projets:', error);
    res.status(500).send('Erreur serveur');
  }
});

module.exports = router;