const { pool } = require('../db');

/**
 * @desc    Get all markets
 * @route   GET /api/marches
 * @access  Private
 */
exports.getAllMarches = async (req, res) => {
  try {
    console.log('📑 Requête GET /api/marches reçue');

    const query = `
      SELECT 
        b.numbon as id_marche,
        b.titre,
        b.datbon,
        b.findatelivraison,
        b.montant,
        b.reference,
        f.designation as fournisseur_nom
      FROM boncde b
      LEFT JOIN fournisseur f ON b.codfour = f.codfour
      ORDER BY b.datbon DESC
    `;
    const result = await pool.query(query);
    
    console.log(`✅ ${result.rows.length} marché(s) trouvé(s)`);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Erreur récupération marchés:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des marchés',
      error: error.message
    });
  }
};

/**
 * @desc    Create a new market
 * @route   POST /api/marches
 * @access  Private
 */
exports.createMarche = async (req, res) => {
  try {
    const { titre, datbon, type, findatelivraison, codfour, objet, reference } = req.body;

    const query = `
      INSERT INTO boncde (titre, datbon, type, findatelivraison, codfour, objet, reference) 
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    const values = [titre, datbon, type, findatelivraison, codfour, objet, reference];
    const result = await pool.query(query, values);
    
    res.status(201).json({
      success: true,
      message: 'Marché créé avec succès',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Erreur création marché:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création du marché',
      error: error.message
    });
  }
};

/**
 * @desc    Update a market
 * @route   PUT /api/marches/:id
 * @access  Private
 */
exports.updateMarche = async (req, res) => {
  const { id } = req.params;
  const { titre, datbon, type, findatelivraison, codfour, objet, reference } = req.body;

  try {
    const result = await pool.query(
      `UPDATE boncde 
       SET titre = $1, datbon = $2, type = $3, findatelivraison = $4, codfour = $5, objet = $6, reference = $7, datmaj = NOW()
       WHERE numbon = $8 RETURNING *`,
      [titre, datbon, type, findatelivraison, codfour, objet, reference, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Marché non trouvé.' });
    }

    res.json({ success: true, message: 'Marché modifié avec succès.', data: result.rows[0] });
  } catch (error) {
    console.error(`❌ Erreur lors de la modification du marché ${id}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

/**
 * @desc    Delete a market
 * @route   DELETE /api/marches/:id
 * @access  Private
 */
exports.deleteMarche = async (req, res) => {
  const { id } = req.params;
  try {
    // TODO: Consider transaction to delete related marche_details and artboncde entries
    const result = await pool.query('DELETE FROM boncde WHERE numbon = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Marché non trouvé.' });
    }
    res.json({ success: true, message: 'Marché supprimé avec succès.' });
  } catch (error) {
    console.error(`❌ Erreur lors de la suppression du marché ${id}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

/**
 * @desc    Recalculate and update the total amount of a market
 * @route   POST /api/marches/:id/update-montant
 * @access  Private
 */
exports.updateMontant = async (req, res) => {
  const { id: numbon } = req.params;

  try {
    const totalResult = await pool.query(`
      SELECT COALESCE(SUM(md.quantite * a.pu), 0) as nouveau_montant
      FROM marche_details md
      JOIN article a ON md.codart = a.codart
      WHERE md.numbon = $1
    `, [numbon]);

    const nouveauMontant = totalResult.rows[0].nouveau_montant;

    await pool.query('UPDATE boncde SET montant = $1 WHERE numbon = $2', [nouveauMontant, numbon]);

    res.json({ success: true, message: 'Montant du marché mis à jour.', nouveau_montant: nouveauMontant });

  } catch (error) {
    console.error(`❌ Erreur lors de la mise à jour du montant pour le marché ${numbon}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la mise à jour du montant.' });
  }
};