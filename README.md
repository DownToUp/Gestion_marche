# Application de Gestion des Marchés

## 1. Description du Projet

Cette application a pour objectif de faciliter la gestion et le suivi des marchés publics. Elle permet de gérer l'ensemble du cycle de vie d'un marché, depuis sa création jusqu'à la livraison finale.

### Fonctionnalités Principales

*   **Gestion des Tiers :** Fournisseurs, bénéficiaires.
*   **Catalogue :** Gestion des articles, familles d'articles et unités de mesure.
*   **Marchés :** Création et suivi des marchés et de leurs lots.
*   **Commandes :** Génération et suivi des bons de commande.
*   **Livraisons :** Suivi des bons de livraison et de la consommation.
*   **Avenants :** Gestion des modifications de marché.
*   **Tableau de Bord :** Visualisation des statistiques clés et des notifications.
*   **Gestion des Utilisateurs :** Contrôle d'accès basé sur les rôles et permissions.
*   **Rapports :** Génération de rapports PDF et export de données Excel.

## 2. Instructions de Lancement

### Prérequis

*   [Node.js](https://nodejs.org/) (version 16 ou supérieure)
*   [PostgreSQL](https://www.postgresql.org/download/)
*   Un client `git`

### Backend

1.  **Cloner le dépôt :**
    ```bash
    git clone <URL_DU_DEPOT>
    cd "Gestion-marché app"
    ```

2.  **Accéder au dossier backend :**
    ```bash
    cd backend
    ```

3.  **Installer les dépendances :**
    ```bash
    npm install
    ```

4.  **Configurer l'environnement :**
    *   Créez un fichier `.env` à la racine du dossier `backend`.
    *   Inspirez-vous du fichier `backend/config/database.js` pour y ajouter les variables de connexion à votre base de données PostgreSQL. Exemple :
        ```
        DB_USER=postgres
        DB_HOST=localhost
        DB_DATABASE=votre_base_de_donnees
        DB_PASSWORD=votre_mot_de_passe
        DB_PORT=5432
        JWT_SECRET=votre_secret_jwt
        ```

5.  **Initialiser la base de données :**
    *   Assurez-vous que votre serveur PostgreSQL est en cours d'exécution.
    *   Exécutez le script d'initialisation pour créer les tables nécessaires :
    ```bash
    npm run init-db
    ```

6.  **Lancer le serveur :**
    *   Pour le développement (avec rechargement automatique) :
        ```bash
        npm run dev
        ```
    *   Pour la production :
        ```bash
        npm start
        ```
    Le serveur sera accessible à l'adresse `http://localhost:5000` (ou le port configuré).

### Frontend

1.  **Accéder au dossier frontend :**
    ```bash
    cd ../frontend
    ```

2.  **Installer les dépendances :**
    ```bash
    npm install
    ```

3.  **Lancer l'application :**
    ```bash
    npm start
    ```
    L'application sera automatiquement ouverte dans votre navigateur à l'adresse `http://localhost:3000`.

## 3. Organisation des Dossiers

```
Gestion-marché app/
├── backend/         # API Node.js / Express
│   ├── controllers/ # Logique métier
│   ├── models/      # Modèles de données (PostgreSQL)
│   ├── routes/      # Définition des routes de l'API
│   ├── middleware/  # Middlewares (auth, etc.)
│   ├── services/    # Services (PDF, Excel)
│   └── app.js       # Point d'entrée du serveur
│
├── frontend/        # Application client React
│   ├── src/
│   │   ├── components/ # Composants React réutilisables
│   │   ├── pages/      # Pages principales de l'application
│   │   ├── context/    # Contexte React (State Management)
│   │   ├── services/   # Logique d'appel à l'API
│   │   └── App.tsx     # Composant racine de l'application
│
└── README.md        # Ce fichier
```

## 4. Captures d'écran

*(Ajoutez ici des captures d'écran de l'application pour illustrer les fonctionnalités clés.)*

*   *Tableau de bord*
*   *Liste des marchés*
*   *Formulaire de bon de commande*
