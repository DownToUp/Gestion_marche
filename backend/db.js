const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'raouf',
  host: process.env.DB_HOST || 'localhost',
  database: 'gestion_marche', // Forcer le nom correct pour éviter les incohérences
  password: process.env.DB_PASSWORD || '12345678',
  port: process.env.DB_PORT || 5432,
});

module.exports = { pool };