const winston = require('winston');
require('winston-daily-rotate-file');

const transport = new winston.transports.DailyRotateFile({
  filename: 'logs/application-%DATE%.log', // Le nom du fichier log
  datePattern: 'YYYY-MM-DD', // Rotation quotidienne
  zippedArchive: true, // Compresser les anciens logs
  maxSize: '20m', // Taille max du fichier : 20 Mo
  maxFiles: '14d', // Garder les logs pendant 14 jours
});

const logger = winston.createLogger({
  level: 'info', // Niveau de log minimum à enregistrer
  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss'
    }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json() // Formatter en JSON
  ),
  transports: [
    // Écrire les logs dans le fichier de rotation
    transport,
    // Également afficher les logs dans la console en développement
    new winston.transports.Console({
      format: winston.format.simple(),
    })
  ]
});

module.exports = logger;