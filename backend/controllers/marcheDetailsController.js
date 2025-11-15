const { pool } = require('../db');
const { notifyAdmin } = require('../utils/notificationUtils');

/**
 * @desc    Get all details for a specific market
 * @route   GET /api/marche-details/:numbon
 * @access  Private
 */
exports.getDetailsForMarche = async (req, res) => {
  const { numbon } = req.params;
  try {
    const query = `
      SELECT 
        md.id_marche_detail,
        md.numbon,
        md.quantite,
        a.codart,
        a.designation as article_designation,
        a.pu as article_pu,
        u.designation as unite_designation,
        l.id as codlot,
        l.emplacement as lot_emplacement,
        b.codbeni,
        b.beneficiaire as beneficiaire_nom
      FROM marche_details md
      JOIN article a ON md.codart = a.codart
      LEFT JOIN lots l ON md.codlot = l.id
      LEFT JOIN beneficiaire b ON md.codbeni = b.codbeni
      LEFT JOIN unite u ON a.unite = u.codunitee
      WHERE md.numbon = $1
      ORDER BY l.emplacement, a.designation;
    `;
    const result = await pool.query(query, [numbon]);
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error(`❌ Erreur récupération détails pour marché ${numbon}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};

/**
 * @desc    Add an article to a market
 * @route   POST /api/marche-details
 * @access  Private
 */
exports.addArticleToMarche = async (req, res) => {
  const { numbon, codart, codlot, codbeni, quantite } = req.body;

  if (!numbon || !codart || !quantite) {
    return res.status(400).json({ success: false, message: 'Marché, article et quantité sont requis.' });
  }

  try {
    const query = `
      INSERT INTO marche_details (numbon, codart, codlot, codbeni, quantite)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    const result = await pool.query(query, [numbon, codart, codlot, codbeni, quantite]);

    // Optionnel: Notifier l'admin
    // await notifyAdmin(req, `Un article a été ajouté au marché #${numbon}`, 'info');

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('❌ Erreur ajout article au marché:', error);
     if (error.code === '23505') { // unique constraint violation
      return res.status(409).json({ success: false, message: 'Cet article existe déjà dans ce lot pour ce marché et ce bénéficiaire.' });
    }
    res.status(500).json({ success: false, message: 'Erreur serveur lors de l\'ajout de l\'article.' });
  }
};

/**
 * @desc    Remove an article from a market
 * @route   DELETE /api/marche-details/:id_marche_detail
 * @access  Private
 */
exports.removeArticleFromMarche = async (req, res) => {
  const { id_marche_detail } = req.params;

  try {
    const result = await pool.query('DELETE FROM marche_details WHERE id_marche_detail = $1', [id_marche_detail]);

    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Détail de marché non trouvé.' });
    }

    res.json({ success: true, message: 'Article retiré du marché avec succès.' });
  } catch (error) {
    console.error(`❌ Erreur suppression détail de marché ${id_marche_detail}:`, error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
};