# Guide de Test Rapide

## 🚀 Démarrage Rapide

### 1. Préparer la Base de Données
```powershell
# Ouvrir pgAdmin ou psql
# Exécuter dans l'ordre :
# - migrations/005_create_article_marche_bcm.sql
# - migrations/006_adapt_commande_for_lot_benef.sql
# - migrations/007_adapt_reception_for_lot_benef.sql
# - migrations/008_create_fiche_livraison_table.sql
```

### 2. Démarrer les Serveurs

**Terminal 1 - Backend:**
```powershell
cd backend
npm start
```

**Terminal 2 - Frontend:**
```powershell
cd frontend
npm start
```

### 3. Tester le Workflow

1. **Se connecter** → http://localhost:3000/login

2. **Créer un achat** → http://localhost:3000/marches/new
   - Type: MARCHE
   - Référence: M-TEST-001
   - Remplir les champs requis

3. **Gérer articles par lot** → `/marches/:id/articles`
   - Créer un lot (ex: "Bizerte")
   - Ajouter un article
   - Répartir aux bénéficiaires

4. **Créer une commande** → `/marches/:id/commandes/new`
   - Sélectionner lot et bénéficiaire
   - Sélectionner articles et quantités

5. **Créer PV réception** → `/marches/:id/receptions/new`
   - Sélectionner la commande
   - Saisir quantités reçues

6. **Générer fiche PDF** → `/livraisons/:id_reception`
   - Cliquer "Télécharger Fiche PDF"

## ✅ Vérifications Rapides

- [ ] Backend répond sur http://localhost:5000
- [ ] Frontend s'ouvre sur http://localhost:3000
- [ ] Connexion fonctionne
- [ ] Toutes les pages s'affichent sans erreur
- [ ] Le PDF se génère correctement

## 🐛 Problèmes Courants

**Backend ne démarre pas:**
- Vérifier que PostgreSQL est démarré
- Vérifier les identifiants dans `backend/config/db.js`

**Frontend ne démarre pas:**
- Vérifier que le port 3000 est libre
- Exécuter `npm install` dans le dossier frontend

**Erreur 404:**
- Vérifier que les routes sont dans `App.js`
- Vérifier que le backend est démarré

**PDF ne se génère pas:**
- Vérifier les logs du backend
- Vérifier que la réception a des articles

---

**Voir `GUIDE_TEST.md` pour un guide détaillé complet.**



