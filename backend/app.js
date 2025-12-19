require('dotenv').config(); // Load environment variables

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const http = require('http'); // Import http

// Route imports
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const fournisseurRoutes = require('./routes/fournisseur.routes');
const articleRoutes = require('./routes/article.routes');
const familleRoutes = require('./routes/famille.routes');
const beneficiaireRoutes = require('./routes/beneficiaire.routes');
const allocationRoutes = require('./routes/allocation.routes');
const uniteRoutes = require('./routes/unite.routes');
const lotRoutes = require('./routes/lot.routes');
const projetRoutes = require('./routes/projet.routes');
const besoinRoutes = require('./routes/besoin.routes');
const commandeRoutes = require('./routes/commande.routes');
const marcheRoutes = require('./routes/marche.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const reportingRoutes = require('./routes/reporting.routes');
const notificationRoutes = require('./routes/notification.routes');
const adminRoutes = require('./routes/admin.routes');
const receptionRoutes = require('./routes/reception.routes');
const livraisonRoutes = require('./routes/livraison.routes');
const powerbiRoutes = require('./routes/powerbi.routes');

// Services
const notificationService = require('./services/notification.service');
const logger = require('./services/logger.service');

// App setup
const app = express();
const server = http.createServer(app);
const port = process.env.PORT || 5000;
notificationService.init(server); // Backend port

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use('/uploads', express.static('uploads'));

// Root endpoint – list available API namespaces
app.get('/', (req, res) => {
  res.json({
    message: 'Backend API – available endpoints',
    endpoints: [
      '/api/auth',
      '/api/users',
      '/api/fournisseurs',
      '/api/articles',
      '/api/familles',
      '/api/beneficiaires',
      '/api/unites',
      '/api/lots',
      '/api/lots/available-beneficiaries',
      '/api/projets',
      '/api/besoins',
      '/api/commandes',
      '/api/marches',
      '/api/dashboard',
      '/api/reporting',
      '/api/notifications',
      '/api/admin',
      '/api/receptions',
      '/api/livraisons',
      '/api/powerbi'
    ]
  });
  // Port changed to 5000
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/fournisseurs', fournisseurRoutes);
app.use('/api/articles', articleRoutes);
app.use('/api/familles', familleRoutes);
app.use('/api/beneficiaires', beneficiaireRoutes);
app.use('/api/allocations', allocationRoutes);
app.use('/api/unites', uniteRoutes);
app.use('/api/lots', lotRoutes);
app.use('/api/projets', projetRoutes);
app.use('/api/besoins', besoinRoutes);
app.use('/api/commandes', commandeRoutes);
app.use('/api/marches', marcheRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reporting', reportingRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/receptions', receptionRoutes);
app.use('/api/livraisons', livraisonRoutes);
app.use('/api/powerbi', powerbiRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error('🔥 Erreur serveur :', err.message);
  res.status(500).json({ error: err.message });
});

// Initialise daily log generation
const dailyLogService = require('./services/daily-log.service');
dailyLogService.initDailyLogCron();

// Start server
server.listen(port, () => {
  console.log(`🚀 Serveur Express lancé sur le port ${port}`);
});
