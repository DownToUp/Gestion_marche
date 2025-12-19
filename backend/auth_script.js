// auth_script.js

const BASE_URL = 'http://localhost:5000';

// --- Données pour l'utilisateur "raouf" ---
const userData = {
  nom_complet: 'Raouf',
  login: 'raouf',
  password: 'raouf',
  email: 'raouf@example.com', // L'email est requis par la DB
  id_privilege: 1, // On suppose que le privilège 1 (admin/défaut) existe
};

const loginData = {
  login: 'raouf',
  password: 'raouf',
};

/**
 * Tente d'inscrire l'utilisateur.
 * Ignore l'erreur si l'utilisateur existe déjà (code 409).
 */
async function registerUser() {
  try {
    console.log('Tentative d\'enregistrement de l\'utilisateur "raouf"...');
    const response = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ Utilisateur "raouf" enregistré avec succès:', result.login);
    } else if (response.status === 409) {
      console.log('ℹ️  L\'utilisateur "raouf" existe déjà. L\'enregistrement est ignoré.');
    } else {
      // Gérer les autres erreurs HTTP
      const errorResult = await response.json();
      throw new Error(`Échec de l\'enregistrement: ${response.status} - ${errorResult.error}`);
    }
  } catch (error) {
    console.error('❌ Erreur lors de l\'enregistrement:', error.message);
    // On ne propage pas l'erreur pour permettre à la connexion de continuer
  }
}

/**
 * Tente de connecter l'utilisateur et affiche le token.
 */
async function loginUser() {
  try {
    console.log('\nTentative de connexion avec l\'utilisateur "raouf"...');
    const response = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(loginData),
    });

    if (response.ok) {
      const result = await response.json();
      console.log('✅ Connexion réussie !');
      console.log('🔑 Votre token JWT est:\n');
      console.log('------------------------------------');
      console.log(result.token);
      console.log('------------------------------------');
    } else {
      const errorResult = await response.json();
      throw new Error(`Échec de la connexion: ${response.status} - ${errorResult.error}`);
    }
  } catch (error) {
    console.error('❌ Erreur lors de la connexion:', error.message);
  }
}

/**
 * Exécute le script : enregistrement puis connexion.
 */
async function runAuthScript() {
  await registerUser();
  await loginUser();
}

runAuthScript();
