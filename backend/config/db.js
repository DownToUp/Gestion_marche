// db.js
const { Pool } = require('pg');
const logger = require('../services/logger.service');

const pool = new Pool({
  // Il est fortement recommandé d'utiliser des variables d'environnement
  user: process.env.DB_USER || 'raouf',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'Gestion_marches',
  password: process.env.DB_PASSWORD || '12345678',
  port: process.env.DB_PORT || 5432,
});

pool.on('connect', () => {
  logger.info('Connexion à la base de données établie.');
});

module.exports = pool;
