# 🧪 Guide de Test - Application Gestion de Marchés

## 📚 Documentation Disponible

- **`GUIDE_TEST.md`** - Guide de test complet et détaillé
- **`TEST_RAPIDE.md`** - Guide de test rapide
- **`IMPLEMENTATION_COMPLETE.md`** - Documentation de l'implémentation

## 🚀 Démarrage Rapide

### Option 1 : Script PowerShell (Recommandé)

```powershell
# Vérifier les migrations
.\check-migrations.ps1

# Démarrer l'application
.\start-app.ps1
```

### Option 2 : Manuel

**1. Exécuter les migrations SQL**
- Ouvrir pgAdmin ou psql
- Exécuter dans l'ordre :
  - `backend/migrations/005_create_article_marche_bcm.sql`
  - `backend/migrations/006_adapt_commande_for_lot_benef.sql`
  - `backend/migrations/007_adapt_reception_for_lot_benef.sql`
  - `backend/migrations/008_create_fiche_livraison_table.sql`

**2. Démarrer le Backend**
```powershell
cd backend
npm start
```

**3. Démarrer le Frontend** (dans un autre terminal)
```powershell
cd frontend
npm start
```

**4. Ouvrir l'application**
- Navigateur : http://localhost:3000

## ✅ Checklist de Test

### Tests de Base
- [ ] Backend démarre sur port 5000
- [ ] Frontend démarre sur port 3000
- [ ] Connexion fonctionne
- [ ] Dashboard s'affiche

### Tests du Workflow
- [ ] Créer un achat (MARCHE/BCM/AVENANT)
- [ ] Créer un lot
- [ ] Ajouter article à l'achat
- [ ] Ajouter article au lot
- [ ] Répartir aux bénéficiaires
- [ ] Créer une commande (lot + bénéficiaire)
- [ ] Créer un PV réception
- [ ] Générer fiche de livraison PDF

### Tests de Validation
- [ ] Quantité commandée ≤ Quantité disponible
- [ ] Quantité reçue ≤ Quantité commandée
- [ ] Erreurs affichées correctement

## 🎯 Scénario de Test Complet

Voir `GUIDE_TEST.md` section "Scénario de Test Complet" pour un exemple détaillé.

## 🐛 Dépannage

### Backend ne démarre pas
- Vérifier PostgreSQL est démarré
- Vérifier `backend/config/db.js`
- Vérifier port 5000 libre

### Frontend ne démarre pas
- Vérifier port 3000 libre
- Exécuter `npm install` dans frontend

### Erreurs de base de données
- Vérifier migrations exécutées
- Vérifier connexion PostgreSQL
- Vérifier logs backend

### PDF ne se génère pas
- Vérifier `jspdf` installé
- Vérifier logs backend
- Vérifier réception a des articles

## 📞 Support

En cas de problème :
1. Vérifier les logs backend (terminal)
2. Vérifier la console navigateur (F12)
3. Vérifier `GUIDE_TEST.md` section "Dépannage"

---

**Bon test ! 🎉**

