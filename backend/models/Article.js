const db = require('../config/database');

class Article {
  static async create(articleData) {
    const { designation, codfam, unite, pu, emplacement, niveauReaprovisi } = articleData;
    const query = `
      INSERT INTO article (designation, codfam, unite, pu, emplacement, niveaureaprovisi) 
      VALUES ($1, $2, $3, $4, $5, $6) 
      RETURNING *
    `;
    const values = [designation, codfam, unite, pu, emplacement, niveauReaprovisi];
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async findAll() {
    const query = `
      SELECT a.*, f.famille, u.designation as unite_designation 
      FROM article a 
      LEFT JOIN famille f ON a.codfam = f.codfam 
      LEFT JOIN unite u ON a.unite = u.codunitee
      ORDER BY a.codart
    `;
    const result = await db.query(query);
    return result.rows;
  }

  static async findById(codart) {
    const query = 'SELECT * FROM article WHERE codart = $1';
    const result = await db.query(query, [codart]);
    return result.rows[0];
  }

  static async update(codart, articleData) {
    const { designation, codfam, unite, pu, emplacement, niveauReaprovisi } = articleData;
    const query = `
      UPDATE article 
      SET designation = $1, codfam = $2, unite = $3, pu = $4, emplacement = $5, niveaureaprovisi = $6 
      WHERE codart = $7 
      RETURNING *
    `;
    const values = [designation, codfam, unite, pu, emplacement, niveauReaprovisi, codart];
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async delete(codart) {
    const query = 'DELETE FROM article WHERE codart = $1 RETURNING *';
    const result = await db.query(query, [codart]);
    return result.rows[0];
  }
}

module.exports = Article;