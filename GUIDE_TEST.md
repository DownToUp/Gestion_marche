# Guide de Test - Application Gestion de Marchés

## 📋 Prérequis

### 1. Vérifier les dépendances
```bash
# Backend
cd backend
npm install

# Frontend
cd frontend
npm install
```

### 2. Vérifier la base de données
- PostgreSQL doit être démarré
- Base de données `Gestion_marches` doit exister
- Utilisateur `raouf` avec mot de passe `12345678` (ou modifier `backend/config/db.js`)

### 3. Exécuter les migrations SQL
```bash
# Depuis le dossier backend
psql -U raouf -d Gestion_marches -f migrations/005_create_article_marche_bcm.sql
psql -U raouf -d Gestion_marches -f migrations/006_adapt_commande_for_lot_benef.sql
psql -U raouf -d Gestion_marches -f migrations/007_adapt_reception_for_lot_benef.sql
psql -U raouf -d Gestion_marches -f migrations/008_create_fiche_livraison_table.sql
```

**OU** via pgAdmin ou un autre client PostgreSQL :
- Ouvrir chaque fichier `.sql` dans l'ordre (005, 006, 007, 008)
- Exécuter chaque script

## 🚀 Démarrer l'Application

### Terminal 1 - Backend
```bash
cd backend
npm start
# Le serveur devrait démarrer sur http://localhost:5000
```

### Terminal 2 - Frontend
```bash
cd frontend
npm start
# L'application devrait s'ouvrir sur http://localhost:3000
```

## ✅ Tests à Effectuer

### Test 1 : Vérifier que les serveurs démarrent

**Backend :**
- Ouvrir http://localhost:5000
- Devrait afficher : `{"message":"Backend API – available endpoints",...}`

**Frontend :**
- Ouvrir http://localhost:3000
- Devrait afficher la page de connexion ou landing page

### Test 2 : Se connecter
1. Aller sur http://localhost:3000/login
2. Entrer vos identifiants
3. Vérifier que vous êtes redirigé vers le dashboard

### Test 3 : Créer un Achat (MARCHE)

**Étape 1 : Accéder à la page**
- Cliquer sur "Marchés" dans le menu
- Cliquer sur "Nouveau Marché" ou aller sur `/marches/new`

**Étape 2 : Remplir le formulaire**
```
Type d'achat: MARCHE
Référence: M-TEST-001
Objet: Test d'achat de matériaux
Date: (date du jour)
Montant: 50000
Fournisseur: (sélectionner un fournisseur existant)
Famille: (sélectionner une famille existante)
```

**Étape 3 : Vérifier**
- ✅ Message de succès affiché
- ✅ Redirection vers la page de détail du marché
- ✅ Le marché apparaît dans la liste

### Test 4 : Ajouter des Articles par Lot

**Étape 1 : Accéder à la page**
- Depuis la page de détail du marché, aller sur `/marches/:id/articles`
- OU cliquer sur "Gérer Articles par Lot"

**Étape 2 : Créer un Lot**
- Cliquer sur "+ Nouveau Lot"
- Remplir :
  ```
  Nom du Lot: Bizerte
  Préfixe: B
  ```
- Cliquer "Créer"
- ✅ Le lot apparaît dans la liste à gauche

**Étape 3 : Ajouter un Article à l'Achat**
- Cliquer sur "+ Ajouter Article"
- Sélectionner un article du catalogue
- Entrer Prix Unitaire (ex: 2.50)
- Cliquer "Ajouter"
- ✅ L'article est ajouté à `article_marche_bcm`

**Étape 4 : Ajouter l'Article au Lot**
- Sélectionner le lot "Bizerte"
- Cliquer "+ Ajouter Article"
- Sélectionner l'article ajouté
- Entrer Quantité Globale (ex: 100)
- Cliquer "Ajouter"

**Étape 5 : Répartir aux Bénéficiaires**
- Cliquer sur "Répartir" pour l'article
- Ajouter des bénéficiaires :
  ```
  Bénéficiaire 1: dggm, Quantité: 50
  Bénéficiaire 2: eiat, Quantité: 50
  ```
- ✅ Vérifier que la somme = quantité globale (100)
- Cliquer "Sauvegarder"
- ✅ La répartition est sauvegardée

### Test 5 : Créer une Commande

**Étape 1 : Accéder à la page**
- Aller sur `/marches/:id/commandes/new`
- OU depuis la page du marché, cliquer "Créer Commande"

**Étape 2 : Sélectionner Lot et Bénéficiaire**
- Sélectionner le lot "Bizerte"
- Sélectionner le bénéficiaire "dggm"
- ✅ Les articles disponibles s'affichent avec quantités disponibles

**Étape 3 : Sélectionner les Articles**
- Pour chaque article, entrer la quantité à commander
- ✅ La quantité ne peut pas dépasser la quantité disponible
- Remplir :
  ```
  Référence Commande: CMD-TEST-001
  Date Commande: (date du jour)
  Observation: (optionnel)
  ```

**Étape 4 : Créer la Commande**
- Cliquer "Créer la Commande"
- ✅ Message de succès
- ✅ La commande est créée avec `id_lot` et `id_beneficiaire`

### Test 6 : Créer un PV de Réception

**Étape 1 : Accéder à la page**
- Aller sur `/marches/:id/receptions/new`
- OU depuis la page du marché, cliquer "Créer PV Réception"

**Étape 2 : Sélectionner une Commande**
- Sélectionner la commande créée précédemment
- ✅ Les articles de la commande s'affichent avec quantités commandées

**Étape 3 : Saisir les Quantités Reçues**
- Pour chaque article, entrer la quantité reçue
- ✅ La quantité reçue ne peut pas dépasser la quantité commandée
- Remplir :
  ```
  N° PV: PV-TEST-001
  Date Réception: (date du jour)
  Référence BL: BL-TEST-001 (optionnel)
  Date BL: (optionnel)
  Observation: (optionnel)
  ```

**Étape 4 : Créer le PV**
- Cliquer "Créer le PV de Réception"
- ✅ Message de succès
- ✅ Redirection vers la page de livraison

### Test 7 : Générer Fiche de Livraison PDF

**Étape 1 : Accéder à la page**
- Aller sur `/livraisons/:id_reception`
- OU depuis la page du marché, cliquer "Fiches de Livraison"

**Étape 2 : Voir les Réceptions**
- ✅ La liste des réceptions s'affiche
- Cliquer sur "Détails" pour une réception

**Étape 3 : Générer le PDF**
- Cliquer "Télécharger Fiche PDF"
- ✅ Le PDF se télécharge
- ✅ Le PDF contient :
  - Informations achat
  - Informations commande
  - Informations lot et bénéficiaire
  - Informations PV réception
  - Tableau des articles (Qté Cmd, Qté Reçue, Prix, Total)
  - Montant total
  - Signatures

**OU** Cliquer "Ouvrir dans Nouvel Onglet"
- ✅ Le PDF s'ouvre dans un nouvel onglet du navigateur

## 🔍 Vérifications dans la Base de Données

### Vérifier les données créées

```sql
-- Vérifier les achats
SELECT * FROM marche_unified ORDER BY id DESC LIMIT 5;

-- Vérifier les articles des achats
SELECT * FROM article_marche_bcm ORDER BY id_m_bc DESC LIMIT 5;

-- Vérifier les lots
SELECT * FROM lot ORDER BY id_lot DESC LIMIT 5;

-- Vérifier les répartitions
SELECT la.*, lab.* 
FROM lot_article la
JOIN lot_article_benef lab ON la.id_lot_article = lab.id_lot_article
ORDER BY la.id_lot_article DESC LIMIT 10;

-- Vérifier les commandes
SELECT * FROM commande ORDER BY numcommande DESC LIMIT 5;

-- Vérifier les réceptions
SELECT * FROM reception ORDER BY id DESC LIMIT 5;

-- Vérifier les fiches de livraison
SELECT * FROM fiche_livraison ORDER BY id_fiche DESC LIMIT 5;
```

## ⚠️ Tests de Validation

### Test 1 : Validation Quantités
- ❌ Essayer de commander plus que la quantité disponible
- ✅ Devrait afficher une erreur

### Test 2 : Validation Quantités Reçues
- ❌ Essayer de recevoir plus que la quantité commandée
- ✅ Devrait afficher une erreur

### Test 3 : Validation Répartition
- ❌ Essayer de répartir une somme différente de la quantité globale
- ⚠️ Actuellement non bloqué côté frontend, mais devrait être validé

### Test 4 : Données Manquantes
- ❌ Essayer de créer une commande sans lot
- ❌ Essayer de créer une commande sans bénéficiaire
- ✅ Devrait afficher des erreurs de validation

## 🐛 Dépannage

### Problème : Le backend ne démarre pas
```bash
# Vérifier les logs
cd backend
npm start

# Vérifier que le port 5000 n'est pas utilisé
netstat -ano | findstr :5000
```

### Problème : Le frontend ne démarre pas
```bash
# Vérifier les logs
cd frontend
npm start

# Vérifier que le port 3000 n'est pas utilisé
netstat -ano | findstr :3000
```

### Problème : Erreur de connexion à la base de données
- Vérifier que PostgreSQL est démarré
- Vérifier les identifiants dans `backend/config/db.js`
- Vérifier que la base `Gestion_marches` existe

### Problème : Erreur 404 sur les routes
- Vérifier que les routes sont bien ajoutées dans `App.js`
- Vérifier que le backend répond sur `/api/...`

### Problème : PDF ne se génère pas
- Vérifier que `jspdf` et `jspdf-autotable` sont installés
- Vérifier les logs du backend pour les erreurs
- Vérifier que la réception existe et a des articles

## 📊 Checklist de Test Complète

- [ ] Backend démarre sans erreur
- [ ] Frontend démarre sans erreur
- [ ] Connexion fonctionne
- [ ] Création d'achat fonctionne
- [ ] Création de lot fonctionne
- [ ] Ajout d'article à l'achat fonctionne
- [ ] Ajout d'article au lot fonctionne
- [ ] Répartition aux bénéficiaires fonctionne
- [ ] Création de commande fonctionne
- [ ] Validation quantités commandées fonctionne
- [ ] Création PV réception fonctionne
- [ ] Validation quantités reçues fonctionne
- [ ] Génération PDF fonctionne
- [ ] PDF contient toutes les informations
- [ ] Téléchargement PDF fonctionne
- [ ] Ouverture PDF dans nouvel onglet fonctionne

## 🎯 Scénario de Test Complet

### Scénario : Achat complet de briques

1. **Créer l'achat**
   - Type: MARCHE
   - Référence: M-BRIQUE-001
   - Montant: 100000

2. **Créer 2 lots**
   - Lot 1: Bizerte (préfixe B)
   - Lot 2: Sousse (préfixe S)

3. **Ajouter article "Brique"**
   - Prix: 2.50
   - Ajouter au lot Bizerte: 100 unités
   - Répartir: 50 dggm, 50 eiat
   - Ajouter au lot Sousse: 200 unités
   - Répartir: 100 dgt, 100 dggm

4. **Créer 2 commandes**
   - Commande 1: Lot Bizerte, Bénéficiaire dggm, 50 briques
   - Commande 2: Lot Sousse, Bénéficiaire dgt, 100 briques

5. **Créer 2 PV réception**
   - PV 1: Pour commande 1, recevoir 50 briques
   - PV 2: Pour commande 2, recevoir 100 briques

6. **Générer 2 fiches de livraison**
   - Fiche 1: Pour PV 1
   - Fiche 2: Pour PV 2
   - Vérifier que chaque fiche contient les bonnes informations

---

**✅ Si tous ces tests passent, l'application est fonctionnelle !**



