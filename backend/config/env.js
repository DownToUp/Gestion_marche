require('dotenv').config();

module.exports = {
  PORT: process.env.PORT || 5000,
  JWT_SECRET: process.env.JWT_SECRET || 'mon_super_secret_jwt_pour_development_2024_changez_moi',
  DB_CONFIG: {
    user: process.env.DB_USER || 'raouf',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'gestion_marche',
    password: process.env.DB_PASSWORD || '12345678',
    port: process.env.DB_PORT || 5432,
  },
  NODE_ENV: process.env.NODE_ENV || 'development'
};