const cron = require('node-cron');
const pool = require('../config/db');
const fs = require('fs');
const path = require('path');

/**
 * Generate daily log file
 * Creates a CSV file with all activity logs from the previous day
 */
async function generateDailyLog() {
    try {
        console.log('Génération du fichier log quotidien...');

        // Get yesterday's date range
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(0, 0, 0, 0);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Fetch all logs from yesterday
        const result = await pool.query(
            `SELECT 
        to_char(created_at, 'YYYY-MM-DD HH24:MI:SS') as date_heure,
        user_login as utilisateur,
        action_type as action,
        entity_type as entite,
        entity_id as id_entite,
        details,
        ip_address as adresse_ip
      FROM activity_logs 
      WHERE created_at >= $1 AND created_at < $2
      ORDER BY created_at ASC`,
            [yesterday, today]
        );

        if (result.rows.length === 0) {
            console.log('Aucune activité à logger pour hier');
            return;
        }

        // Create logs directory if doesn't exist
        const logsDir = path.join(__dirname, '../logs');
        if (!fs.existsSync(logsDir)) {
            fs.mkdirSync(logsDir, { recursive: true });
        }

        // Generate filename
        const dateStr = yesterday.toISOString().split('T')[0];
        const filename = `activity_log_${dateStr}.csv`;
        const filepath = path.join(logsDir, filename);

        // Create CSV content
        const headers = 'Date/Heure,Utilisateur,Action,Entité,ID Entité,Détails,Adresse IP\n';
        const rows = result.rows.map(row => {
            return `"${row.date_heure}","${row.utilisateur || ''}","${row.action}","${row.entite || ''}","${row.id_entite || ''}","${row.details}","${row.adresse_ip || ''}"`;
        }).join('\n');

        const csvContent = '\uFEFF' + headers + rows; // BOM for Excel UTF-8

        // Write file
        fs.writeFileSync(filepath, csvContent, 'utf8');

        console.log(`✓ Fichier log généré: ${filename} (${result.rows.length} entrées)`);

        return filepath;
    } catch (error) {
        console.error('Erreur lors de la génération du log quotidien:', error);
    }
}

/**
 * Initialize cron job for daily log generation
 * Runs every day at midnight (00:00)
 */
function initDailyLogCron() {
    // Schedule: '0 0 * * *' = Every day at 00:00
    cron.schedule('0 0 * * *', () => {
        console.log('Démarrage génération log quotidien...');
        generateDailyLog();
    }, {
        timezone: "Europe/Paris"
    });

    console.log('✓ Cron job configuré: génération log quotidien à minuit');
}

module.exports = {
    generateDailyLog,
    initDailyLogCron
};
