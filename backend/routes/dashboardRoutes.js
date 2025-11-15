const express = require('express');
const router = express.Router();
const { pool } = require('../db'); // Utiliser le pool centralisé
const { protect } = require('../middleware/authMiddleware'); // Importer le middleware
const path = require('path');
const fs = require('fs');

// GET /api/dashboard/stats
router.get('/stats', protect, async (req, res) => { // <-- Ajouter le middleware 'protect'
  try {
    console.log('📊 Requête GET /api/dashboard/stats reçue');

    // Vérifier si les tables existent
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      AND table_name IN ('boncde', 'article', 'fournisseur', 'notifications') -- Utiliser la nouvelle table boncde
    `);

    const existingTables = tables.rows.map(row => row.table_name);
    
    let stats = {
      marches: { total_marches: 0, marches_actifs: 0, marches_termines: 0, montant_total: 0 },
      articles: { total_articles: 0 },
      fournisseurs: { total_fournisseurs: 0 },
      notifications: { unread_count: 0 }
    };

    // Statistiques des marchés si la table existe
    if (existingTables.includes('boncde')) {
      try {
        const marchesStats = await pool.query(`
          SELECT 
            COUNT(*) as total_marches,
            COUNT(CASE WHEN findatelivraison > NOW() THEN 1 END) as marches_actifs,
            COUNT(CASE WHEN findatelivraison < NOW() THEN 1 END) as marches_termines,
            COALESCE(SUM(montant), 0) as montant_total
          FROM boncde
        `);
        stats.marches = marchesStats.rows[0];
      } catch (error) {
        console.log('Table boncde existe mais erreur de requête:', error.message);
      }
    }

    // Statistiques des articles si la table existe
    if (existingTables.includes('article')) {
      try {
        const articlesStats = await pool.query('SELECT COUNT(*) as total_articles FROM article');
        stats.articles = articlesStats.rows[0];
      } catch (error) {
        console.log('Table article existe mais erreur de requête:', error.message);
      }
    }

    // Statistiques des fournisseurs si la table existe
    if (existingTables.includes('fournisseur')) {
      try {
        const fournisseursStats = await pool.query('SELECT COUNT(*) as total_fournisseurs FROM fournisseur');
        stats.fournisseurs = fournisseursStats.rows[0];
      } catch (error) {
        console.log('Table fournisseur existe mais erreur de requête:', error.message);
      }
    }

    // Statistiques des notifications si la table existe
    if (existingTables.includes('notifications')) { // La vérification se fait en minuscules
      try {
        const userId = req.user.id_user; // <-- Utiliser l'ID de l'utilisateur authentifié
        const notificationsStats = await pool.query('SELECT COUNT(*) as unread_count FROM notifications WHERE id_user = $1 AND is_read = FALSE', [userId]);
        stats.notifications = notificationsStats.rows[0];
      } catch (error) {
        console.log('Table notifications existe mais erreur de requête:', error.message);
      }
    }

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('❌ Erreur récupération stats:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des statistiques',
      error: error.message
    });
  }
});

// GET /api/dashboard/notifications
router.get('/notifications', protect, async (req, res) => {
  const userId = req.user.id_user; 

  try {
    console.log('🔔 Requête GET /api/dashboard/notifications reçue');
    
    // Récupérer les 10 dernières notifications pour l'utilisateur
    const notificationsResult = await pool.query(
      'SELECT * FROM notifications WHERE id_user = $1 ORDER BY created_at DESC LIMIT 10',
      [userId]
    );
    
    // Compter les notifications non lues
    const unreadCountResult = await pool.query(
      'SELECT COUNT(*) FROM notifications WHERE id_user = $1 AND is_read = FALSE',
      [userId]
    );
    
    res.json({
      success: true,
      data: notificationsResult.rows,
      unreadCount: parseInt(unreadCountResult.rows[0].count, 10)
    });
  } catch (error) {
    console.error('❌ Erreur récupération notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des notifications',
      error: error.message
    });
  }
});

// POST /api/dashboard/notifications/mark-read
router.post('/notifications/mark-read', protect, async (req, res) => {
  const userId = req.user.id_user;

  try {
    await pool.query(
      'UPDATE notifications SET is_read = TRUE WHERE id_user = $1 AND is_read = FALSE',
      [userId]
    );
    res.json({ success: true, message: 'Notifications marquées comme lues.' });
  } catch (error) {
    console.error('❌ Erreur lors de la mise à jour des notifications:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

// DELETE /api/dashboard/notifications/:id - Supprimer une notification (Admin seulement)
router.delete('/notifications/:id', protect, async (req, res) => {
  const { id } = req.params;

  if (req.user.nom_privilege !== 'Admin') {
    return res.status(403).json({ success: false, message: 'Action non autorisée.' });
  }

  try {
    const result = await pool.query('DELETE FROM notifications WHERE id_notification = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ success: false, message: 'Notification non trouvée.' });
    }
    res.json({ success: true, message: 'Notification supprimée.' });
  } catch (error) {
    console.error('❌ Erreur lors de la suppression de la notification:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

// GET /api/dashboard/logs/notifications - Télécharger les logs de notifications (Admin)
router.get('/logs/notifications', protect, (req, res) => {
  // Sécuriser la route pour les administrateurs uniquement
  if (req.user.nom_privilege !== 'Admin') {
    return res.status(403).json({ success: false, message: 'Accès non autorisé. Seuls les administrateurs peuvent accéder à cette ressource.' });
  }

  const logFilePath = path.join(__dirname, '..', 'logs', 'notification.log');

  if (fs.existsSync(logFilePath)) {
    res.download(logFilePath, 'notification.log', (err) => {
      if (err) {
        console.error("❌ Erreur lors du téléchargement du fichier de log:", err);
        res.status(500).send("Impossible de télécharger le fichier.");
      }
    });
  } else {
    res.status(404).send("Le fichier de log n'existe pas.");
  }
});

module.exports = router;