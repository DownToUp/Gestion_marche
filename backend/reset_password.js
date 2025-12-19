// reset_password.js
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

// --- Configuration de la base de données (depuis config/db.js) ---
const dbConfig = {
  user: process.env.DB_USER || 'raouf',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'Gestion_marches',
  password: process.env.DB_PASSWORD || '12345678',
  port: process.env.DB_PORT || 5432,
};

const pool = new Pool(dbConfig);

// --- Données à mettre à jour ---
const loginToUpdate = 'raouf';
const newPassword = 'raouf';

/**
 * Met à jour le mot de passe de l'utilisateur dans la base de données.
 */
async function resetPassword() {
  console.log(`Tentative de réinitialisation du mot de passe pour l'utilisateur "${loginToUpdate}"...`);

  try {
    // Hacher le nouveau mot de passe
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);
    console.log('Nouveau hachage de mot de passe généré.');

    // Exécuter la mise à jour
    const result = await pool.query(
      'UPDATE utilisateur SET password_hash = $1 WHERE login = $2',
      [passwordHash, loginToUpdate]
    );

    // Vérifier si la mise à jour a affecté une ligne
    if (result.rowCount > 0) {
      console.log(`✅ Le mot de passe pour l'utilisateur "${loginToUpdate}" a été réinitialisé avec succès.`);
    } else {
      console.warn(`⚠️ L'utilisateur "${loginToUpdate}" n'a pas été trouvé dans la base de données. Aucune mise à jour effectuée.`);
    }

  } catch (error) {
    console.error('❌ Erreur lors de la réinitialisation du mot de passe:', error.message);
  } finally {
    // Fermer la connexion à la base de données
    await pool.end();
    console.log('Connexion à la base de données fermée.');
  }
}

resetPassword();
