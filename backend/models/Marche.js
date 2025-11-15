const db = require('../config/database');

class Marche {
  static async create(marcheData) {
    const { 
      id_marche, type_marche, date_debut, date_fin, codfour, 
      sujet, beneficiaires, articles, montant_global, created_by 
    } = marcheData;
    
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');

      // Insertion du marché
      const marcheQuery = `
        INSERT INTO marche (id_marche, type_marche, date_debut, date_fin, codfour, 
                          sujet, montant_global, created_by, created_at) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) 
        RETURNING *
      `;
      const marcheValues = [id_marche, type_marche, date_debut, date_fin, codfour, 
                           sujet, montant_global, created_by];
      const marcheResult = await client.query(marcheQuery, marcheValues);
      const marche = marcheResult.rows[0];

      // Insertion des bénéficiaires
      for (const codbeni of beneficiaires) {
        const benefQuery = `
          INSERT INTO marche_beneficiaire (id_marche, codbeni) 
          VALUES ($1, $2)
        `;
        await client.query(benefQuery, [id_marche, codbeni]);
      }

      // Insertion des articles
      for (const article of articles) {
        const articleQuery = `
          INSERT INTO marche_article (id_marche, codart, quantite, prix_unitaire, montant_total) 
          VALUES ($1, $2, $3, $4, $5)
        `;
        await client.query(articleQuery, [id_marche, article.codart, article.quantite, 
                                        article.prix_unitaire, article.montant_total]);
      }

      await client.query('COMMIT');
      return marche;

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async findAll() {
    const query = `
      SELECT m.*, f.designation as fournisseur_nom,
             COUNT(DISTINCT mb.codbeni) as nombre_beneficiaires,
             COUNT(DISTINCT ma.codart) as nombre_articles
      FROM marche m
      LEFT JOIN fournisseur f ON m.codfour = f.codfour
      LEFT JOIN marche_beneficiaire mb ON m.id_marche = mb.id_marche
      LEFT JOIN marche_article ma ON m.id_marche = ma.id_marche
      GROUP BY m.id_marche, f.designation
      ORDER BY m.created_at DESC
    `;
    const result = await db.query(query);
    return result.rows;
  }

  static async findById(id_marche) {
    const query = 'SELECT * FROM marche WHERE id_marche = $1';
    const result = await db.query(query, [id_marche]);
    return result.rows[0];
  }

  static async getArticles(id_marche) {
    const query = `
      SELECT ma.*, a.designation, u.designation as unite
      FROM marche_article ma
      LEFT JOIN article a ON ma.codart = a.codart
      LEFT JOIN unite u ON a.unite = u.codunitee
      WHERE ma.id_marche = $1
    `;
    const result = await db.query(query, [id_marche]);
    return result.rows;
  }

  static async getLivraisons(id_marche) {
    const query = `
      SELECT bl.*, SUM(abl.qterecu) as quantite_livree
      FROM bonlivraison1 bl
      LEFT JOIN artbl1 abl ON bl.numbl = abl.numbl
      WHERE bl.numbon = $1
      GROUP BY bl.numbl
    `;
    const result = await db.query(query, [id_marche]);
    return result.rows;
  }
}

module.exports = Marche;