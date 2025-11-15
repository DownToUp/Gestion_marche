const db = require('../config/database');

class User {
  static async create(userData) {
    const { username, password, email, role, permissions } = userData;
    const query = `
      INSERT INTO users (username, password, email, role, permissions, created_at) 
      VALUES ($1, $2, $3, $4, $5, NOW()) 
      RETURNING *
    `;
    const values = [username, password, email, role, permissions];
    const result = await db.query(query, values);
    return result.rows[0];
  }

  static async findByUsername(username) {
    const query = 'SELECT * FROM users WHERE username = $1';
    const result = await db.query(query, [username]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = 'SELECT * FROM users WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async updatePermissions(id, permissions) {
    const query = 'UPDATE users SET permissions = $1, updated_at = NOW() WHERE id = $2 RETURNING *';
    const result = await db.query(query, [permissions, id]);
    return result.rows[0];
  }

  static async findAll() {
    const query = 'SELECT id, username, email, role, permissions, created_at FROM users';
    const result = await db.query(query);
    return result.rows;
  }
}

module.exports = User;