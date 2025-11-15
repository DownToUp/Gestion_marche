const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { PORT } = require('./config/env');
const { pool } = require('./db'); // Importer le pool centralisé
const { createNotification } = require('./services/notificationService'); // Importer le service
const errorHandler = require('./middleware/errorHandler'); // Importer le gestionnaire d'erreurs

const app = express();

app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Créer les dossiers de téléversement s'ils n'existent pas
const uploadsDir = path.join(__dirname, 'uploads');
const avatarsDir = path.join(uploadsDir, 'avatars');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
  console.log('📁 Dossier "uploads" créé.');
}
if (!fs.existsSync(avatarsDir)) {
  fs.mkdirSync(avatarsDir);
  console.log('📁 Dossier "uploads/avatars" créé.');
}

// --- Middlewares de sécurité (doivent être déclarés avant les routes) ---

// 1. CORS doit être appliqué AVANT toutes les routes pour autoriser les requêtes cross-origin.
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'], // Autorise votre frontend
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// 2. Helmet pour sécuriser les en-têtes HTTP.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

// Servir les fichiers statiques du dossier 'uploads'
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Import des routes
const articleRoutes = require('./routes/articleRoutes');
const userRoutes = require('./routes/userRoutes');
const fournisseurRoutes = require('./routes/fournisseurRoutes');
const beneficiaireRoutes = require('./routes/beneficiaireRoutes');
const marcheRoutes = require('./routes/marcheRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const uniteRoutes = require('./routes/uniteRoutes');
const familleRoutes = require('./routes/familleRoutes');
const projetRoutes = require('./routes/projetRoutes');
const lotRoutes = require('./routes/lotRoutes');
const reportingRoutes = require('./routes/reportingRoutes');
const marcheDetailsRoutes = require('./routes/marcheDetailsRoutes');
const privilegeRoutes = require('./routes/privilegeRoutes');

// Routes de l'API
app.use('/api/articles', articleRoutes);
// La route /api/auth était redondante, /api/users/login est la route standard
app.use('/api/users', userRoutes);
app.use('/api/fournisseurs', fournisseurRoutes);
app.use('/api/beneficiaires', beneficiaireRoutes);
app.use('/api/marches', marcheRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/unites', uniteRoutes);
app.use('/api/familles', familleRoutes);
app.use('/api/projets', projetRoutes);
app.use('/api/lots', lotRoutes);
app.use('/api/reporting', reportingRoutes);
app.use('/api/marche-details', marcheDetailsRoutes);
app.use('/api/privileges', privilegeRoutes);

// Routes de base
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '🚀 API Gestion Marchés Publics - Serveur en ligne!',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    endpoints: [
      '/api/articles',
      '/api/fournisseurs', 
      '/api/beneficiaires',
      '/api/marches',
      '/api/dashboard/stats'
    ]
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '✅ API Health Check - OK',
    database: 'PostgreSQL',
    status: 'active',
    timestamp: new Date().toISOString()
  });
});

// Gestion des routes non trouvées
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route non trouvée',
    path: req.originalUrl
  });
});

// Gestionnaire d'erreurs
app.use(errorHandler);

// Démarrage du serveur
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 ==========================================`);
  console.log(`🚀 Serveur backend démarré avec succès!`);
  console.log(`🚀 Port: ${PORT}`);
  console.log(`🚀 Environnement: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🚀 URL: http://localhost:${PORT}`);
  console.log(`🚀 URL API: http://localhost:${PORT}/api/health`);
  console.log(`🚀 ==========================================\n`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ Le port ${PORT} est déjà utilisé!`);
  } else {
    console.error('❌ Erreur de démarrage du serveur:', error.message);
  }
  process.exit(1);
});

module.exports = app;