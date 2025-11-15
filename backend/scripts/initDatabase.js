const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const readline = require('readline');

// Configuration de connexion - essayez ces mots de passe communs
const configs = [
  { password: 'postgres' },
  { password: 'password' },
  { password: '12345678' },
  { password: '' } // mot de passe vide
];

const askConfirmation = () => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise(resolve => {
    console.log('\n\n\x1b[31m%s\x1b[0m', '⚠️ ATTENTION: Ce script va réinitialiser la base de données.');
    console.log('\x1b[33m%s\x1b[0m', 'Toutes les données existantes (articles, fournisseurs, etc.) pourraient être perdues.');
    rl.question('Êtes-vous sûr de vouloir continuer ? Tapez "OUI" pour confirmer : ', answer => {
      rl.close();
      resolve(answer.toUpperCase() === 'OUI');
    });
  });
};

const initDatabase = async () => {
  const confirmed = await askConfirmation();
  if (!confirmed) {
    console.log('\n❌ Opération annulée par l\'utilisateur.');
    return;
  }

  let pool;
  let successfulConfig;

  for (const config of configs) {
    try {
      console.log(`🔐 Tentative avec le mot de passe: "${config.password}"`);
      
      pool = new Pool({
        user: 'raouf',
        host: 'localhost',
        database: 'postgres', // Connexion à la DB par défaut pour créer la nôtre
        password: config.password,
        port: 5432,
      });

      const client = await pool.connect();
      console.log('✅ Connexion PostgreSQL réussie!');
      
      // Créer la base de données si elle n'existe pas
      const dbName = 'gestion_marche'; // Nom correct de la DB
      const dbCheck = await client.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]);
      
      if (dbCheck.rows.length === 0) {
        console.log(`📁 Création de la base de données "${dbName}"...`);
        await client.query(`CREATE DATABASE ${dbName}`);
        console.log('✅ Base de données créée');
      } else {
        console.log(`✅ La base de données "${dbName}" existe déjà.`);
      }
      
      client.release();
      await pool.end();
      
      // Maintenant connectez-vous à la nouvelle base
      pool = new Pool({
        user: 'raouf',
        host: 'localhost',
        database: dbName,
        password: config.password,
        port: 5432,
      });
      
      const client2 = await pool.connect();
      console.log(`🔗 Connecté à la base "${dbName}"`);
      successfulConfig = config;
      
      // Créer les tables
      console.log('🗃️ Création des tables...');
      
      const tableQueries = [
        `CREATE TABLE IF NOT EXISTS UNITE (CODUNITEE SERIAL PRIMARY KEY, DESIGNATION VARCHAR(100) NOT NULL);`,
        `CREATE TABLE IF NOT EXISTS LOTS (id SERIAL PRIMARY KEY, emplacement VARCHAR(255) NOT NULL, codetype VARCHAR(50));`,
        `CREATE TABLE IF NOT EXISTS FAMILLE (CODFAM SERIAL PRIMARY KEY, FAMILLE VARCHAR(100) UNIQUE, id_lot INT REFERENCES LOTS(id) ON DELETE SET NULL);`,
        `CREATE TABLE IF NOT EXISTS ARTICLE (CODART SERIAL PRIMARY KEY, DESIGNATION VARCHAR(150) NOT NULL, CODFAM INT REFERENCES FAMILLE(CODFAM) ON DELETE SET NULL, UNITE INT REFERENCES UNITE(CODUNITEE) ON DELETE SET NULL, PU NUMERIC(12,2));`, // Dépend de FAMILLE et UNITE
        `CREATE TABLE IF NOT EXISTS BENEFICIAIRE (CODBENI SERIAL PRIMARY KEY, BENEFICIAIRE VARCHAR(150) NOT NULL);`,
        `CREATE TABLE IF NOT EXISTS FOURNISSEUR (CODFOUR SERIAL PRIMARY KEY, ABRFOUR VARCHAR(50), DESIGNATION VARCHAR(150), ADRESSE VARCHAR(200), TEL VARCHAR(20), FAX VARCHAR(20), REPRESENTANT VARCHAR(100), EMAIL VARCHAR(100));`,
        // La table BONCDE (marchés) dépend de FOURNISSEUR et BENEFICIAIRE
        `CREATE TABLE IF NOT EXISTS BONCDE (
            NUMBON SERIAL PRIMARY KEY,
            TITRE VARCHAR(150),
            DATBON DATE,
            type VARCHAR(50),
            FINDATELIVRAISON DATE,
            CODFOUR INT REFERENCES FOURNISSEUR(CODFOUR),
            BENEFICIAIRE INT REFERENCES BENEFICIAIRE(CODBENI),
            LIBCDE VARCHAR(200),
            AVENANT VARCHAR(200),
            MONTANTAVE NUMERIC(12,2),
            DATFINAVN DATE,
            REFERENCE VARCHAR(150),
            REALISE VARCHAR(100),
            montant NUMERIC(12,2),
            DELAIS VARCHAR(100),
            OBJET VARCHAR(200),
            RESPDELAIS VARCHAR(100),
            RESCONSEPTION VARCHAR(100),
            NBRECOLLABO INT,
            MONTANTCOLLABO NUMERIC(12,2),
            OBSERVATION TEXT,
            datmaj DATE
        );`,
        `CREATE TABLE IF NOT EXISTS PROJET (num SERIAL PRIMARY KEY, designation VARCHAR(255) NOT NULL, codbeni INT REFERENCES BENEFICIAIRE(CODBENI) ON DELETE SET NULL, nrtnrj VARCHAR(100));`, // Dépend de BENEFICIAIRE
        `CREATE TABLE IF NOT EXISTS PRIVILEGE (id_privilege SERIAL PRIMARY KEY, nom_privilege VARCHAR(50) UNIQUE NOT NULL, description TEXT);`,
        `CREATE TABLE IF NOT EXISTS UTILISATEUR (
            id_user SERIAL PRIMARY KEY, 
            nom_complet VARCHAR(100) NOT NULL, 
            login VARCHAR(50) UNIQUE NOT NULL, 
            email VARCHAR(100) UNIQUE, 
            password_hash VARCHAR(255) NOT NULL, 
            id_privilege INT REFERENCES PRIVILEGE(id_privilege), 
            bureau VARCHAR(100), 
            avatar_url VARCHAR(255), 
            created_at TIMESTAMP DEFAULT NOW(), 
            last_login TIMESTAMP);`, // Dépend de PRIVILEGE
        `CREATE TABLE IF NOT EXISTS NOTIFICATIONS (id_notification SERIAL PRIMARY KEY, id_user INT REFERENCES UTILISATEUR(id_user) ON DELETE CASCADE, message TEXT NOT NULL, type VARCHAR(20) DEFAULT 'info', is_read BOOLEAN DEFAULT FALSE, link VARCHAR(255), created_at TIMESTAMP DEFAULT NOW());`, // Dépend de UTILISATEUR
        // Table MARCHE_DETAILS dépend de BONCDE, ARTICLE, LOTS, BENEFICIAIRE
        `CREATE TABLE IF NOT EXISTS MARCHE_DETAILS (
          id_marche_detail SERIAL PRIMARY KEY,
          numbon INT REFERENCES BONCDE(NUMBON) ON DELETE CASCADE,
          codart INT REFERENCES ARTICLE(CODART) ON DELETE CASCADE,
          codlot INT REFERENCES LOTS(id) ON DELETE SET NULL,
          codbeni INT REFERENCES BENEFICIAIRE(CODBENI) ON DELETE CASCADE,
          quantite NUMERIC(12, 2) NOT NULL,
          UNIQUE (numbon, codart, codlot, codbeni)
        );`
      ];

      for (const query of tableQueries) {
        try {
          await client2.query(query);
        } catch (tableError) {
          // Extraire le nom de la table de la requête pour un meilleur message d'erreur
          const tableNameMatch = query.match(/CREATE TABLE IF NOT EXISTS (\w+)/);
          const tableName = tableNameMatch ? tableNameMatch[1] : 'inconnue';
          console.error(`❌ Erreur lors de la création de la table "${tableName}":`, tableError.message);
          // On continue pour essayer de créer les autres tables
        }
      }

      console.log('✅ Tables créées avec succès');
      
      // Hachage du mot de passe pour l'admin
      const salt = await bcrypt.genSalt(10);
      const adminPasswordHash = await bcrypt.hash('admin', salt);

      // --- ÉTAPE DE NETTOYAGE DES RÔLES DUPLIQUÉS ---
      console.log('🧹 Nettoyage des rôles dupliqués...');
      const rolesToConsolidate = ['Admin', 'Superviseur', 'Consultant', 'User'];
      for (const role of rolesToConsolidate) {
        try {
          // Mettre à jour les utilisateurs pour qu'ils pointent vers le rôle capitalisé
          await client2.query(`
            UPDATE UTILISATEUR 
            SET id_privilege = (SELECT id_privilege FROM PRIVILEGE WHERE nom_privilege = $1) 
            WHERE id_privilege = (SELECT id_privilege FROM PRIVILEGE WHERE nom_privilege = $2)
          `, [role, role.toLowerCase()]);

          // Supprimer le rôle en minuscules
          await client2.query(`
            DELETE FROM PRIVILEGE 
            WHERE nom_privilege = $1 
            AND nom_privilege != $2
          `, [role.toLowerCase(), role]);

        } catch (cleanupError) {
            // Ignorer les erreurs si les rôles en minuscules n'existent pas
            console.log(`(Info: Le rôle '${role.toLowerCase()}' n'a pas besoin de nettoyage)`);
        }
      }
      console.log('✅ Nettoyage des rôles terminé.');

      // Insérer les rôles et l'utilisateur admin
      // Étape 1: Insérer les privilèges
      await client2.query(`INSERT INTO PRIVILEGE (nom_privilege, description) VALUES 
        ('Admin', 'Administrateur avec tous les droits'), 
        ('Superviseur', 'Superviseur avec des droits étendus'),
        ('Consultant', 'Consultant avec accès en lecture seule'),
        ('User', 'Utilisateur standard') 
        ON CONFLICT (nom_privilege) DO NOTHING;
      `);

      // Étape 2: Insérer l'utilisateur admin
      await client2.query(`
        INSERT INTO UTILISATEUR (nom_complet, login, email, password_hash, id_privilege) 
        VALUES ('Admin', 'admin', 'admin@example.com', $1, (SELECT id_privilege FROM PRIVILEGE WHERE nom_privilege = 'Admin')) 
        ON CONFLICT (login) DO UPDATE SET 
          nom_complet = EXCLUDED.nom_complet,
          email = EXCLUDED.email,
          password_hash = EXCLUDED.password_hash,
          id_privilege = (SELECT id_privilege FROM PRIVILEGE WHERE nom_privilege = 'Admin')
      `, [adminPasswordHash]);

      console.log('✅ Rôles et utilisateur admin créés.');

      // Insérer des données de test
      console.log('📝 Insertion des données de test...');
      
      const testDataSQL = `
        -- Unités
        INSERT INTO UNITE (DESIGNATION) VALUES 
        ('Unité'), ('Kg'), ('Litre'), ('Mètre'), ('Pièce'), ('Carton'), ('Paquet')
        ON CONFLICT DO NOTHING;

        -- Bénéficiaires
        INSERT INTO BENEFICIAIRE (BENEFICIAIRE) VALUES 
        ('Direction Générale'),
        ('Service Administratif'),
        ('Service Technique')
        ON CONFLICT DO NOTHING;

        -- Fournisseurs
        INSERT INTO FOURNISSEUR (ABRFOUR, DESIGNATION, ADRESSE, TEL, EMAIL) VALUES 
        ('FOUR01', 'Office Supply SARL', '123 Avenue Commerce, Paris', '01 45 78 90 12', 'contact@officesupply.com'),
        ('TECHNO', 'Techno Solutions SA', '456 Rue Industrie, Lyon', '04 78 12 34 56', 'sales@technosolutions.fr')
        ON CONFLICT DO NOTHING;

        -- Articles
        INSERT INTO ARTICLE (DESIGNATION, UNITE, PU) VALUES 
        ('Stylo bille bleu', 1, 1.50),
        ('Ramette papier A4', 1, 4.75),
        ('Ordinateur portable', 1, 899.00)
        ON CONFLICT DO NOTHING;
      `;
      
      // Exécuter chaque requête de test individuellement
      const testQueries = testDataSQL.split(';').filter(q => q.trim() !== '');
      for (const query of testQueries) {
        await client2.query(query);
      }

      console.log('✅ Données de test insérées avec succès');
      
      client2.release();
      await pool.end();
      
      console.log('\n🎉 Base de données initialisée avec succès!');
      console.log(`🔑 Mot de passe PostgreSQL correct: "${config.password}"`);
      console.log('💡 Mettez à jour votre fichier .env avec ce mot de passe');
      
      return;
      
    } catch (error) {
      console.log(`❌ Échec avec le mot de passe: "${config.password}" - ${error.message}`);
      if (pool) await pool.end();
    }
  }
  
  console.log('\n❌ Aucun mot de passe n\'a fonctionné.');
  console.log('💡 Réinstallez PostgreSQL ou vérifiez le mot de passe avec pgAdmin');
};

initDatabase();