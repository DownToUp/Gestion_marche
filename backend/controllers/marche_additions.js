/**
 * Get beneficiaires for a specific lot
 */
exports.getBeneficiairesByLot = async (req, res) => {
    const { id, id_lot } = req.params;
    try {
        // Get unique beneficiaires from lot_article_benef for this lot
        const query = `
      SELECT DISTINCT b.codbeni, b.beneficiaire as nom_beneficiaire
      FROM lot_article_benef lab
      JOIN lot_article la ON lab.id_lot_article = la.id_lot_article
      JOIN beneficiaire b ON lab.id_beneficiaire = b.codbeni
      WHERE la.id_lot = $1
      ORDER BY b.beneficiaire
    `;
        const { rows } = await pool.query(query, [id_lot]);
        res.json(rows);
    } catch (error) {
        logger.error(`Erreur lors de la récupération des bénéficiaires du lot ${id_lot}`, { error: error.message });
        res.status(500).json({ error: 'Erreur serveur.' });
    }
};

/**
 * Get articles filtered by lot and beneficiaire
 */
exports.getArticlesByLotAndBeneficiaire = async (req, res) => {
    const { id, id_lot, codbeni } = req.params;
    try {
        // Get articles from lot_article with beneficiaire allocation
        const query = `
      SELECT 
        a.codart,
        a.designation,
        amb.prix as prix_unitaire,
        amb.unite as nom_unite,
        lab.qte_affectee as qte_disponible
      FROM lot_article la
      JOIN article_marche_bcm amb ON la.id_m_bc = amb.id_m_bc
      JOIN article a ON amb.codart = a.codart
      JOIN lot_article_benef lab ON la.id_lot_article = lab.id_lot_article
      WHERE la.id_lot = $1 AND lab.id_beneficiaire = $2
      ORDER BY a.designation
    `;
        const { rows } = await pool.query(query, [id_lot, codbeni]);
        res.json(rows);
    } catch (error) {
        logger.error(`Erreur lors de la récupération des articles du lot ${id_lot} pour bénéficiaire ${codbeni}`, { error: error.message });
        res.status(500).json({ error: 'Erreur serveur.' });
    }
};
