# Guide d'Implémentation - Workflow Complet

## ✅ Ce qui a été implémenté (Backend)

### 1. Migrations SQL
- ✅ `005_create_article_marche_bcm.sql` : Table pour articles des achats
- ✅ `006_adapt_commande_for_lot_benef.sql` : Adaptation commande pour lot et bénéficiaire
- ✅ `007_adapt_reception_for_lot_benef.sql` : Adaptation réception pour lot et bénéficiaire
- ✅ `008_create_fiche_livraison_table.sql` : Table pour stocker les fiches générées

### 2. Controllers Backend
- ✅ `commande.controller.js` : 
  - `createCommande` : Créer commande avec lot et bénéficiaire
  - `getCommandesByLot` : Commandes d'un lot
  - `getCommandesByBeneficiaire` : Commandes d'un bénéficiaire
  - `getCommandesByLotAndBeneficiaire` : Commandes filtrées

- ✅ `reception.controller.js` :
  - `createReception` : Créer PV réception avec lot et bénéficiaire
  - Vérification des quantités commandées vs reçues

- ✅ `livraison.controller.js` (NOUVEAU) :
  - `generateFicheLivraison` : Générer PDF fiche de livraison complète
  - `getFicheLivraison` : Récupérer une fiche

### 3. Routes API
- ✅ `/api/commandes` : Routes commandes (avec filtres lot/bénéficiaire)
- ✅ `/api/receptions` : Routes réceptions
- ✅ `/api/livraisons` : Routes livraisons (NOUVEAU)

## 📋 Workflow Complet

### Étape 1 : Créer un Achat
```
POST /api/marches
Body: {
  reference: "M-001",
  type_achat: "MARCHE", // ou "BCM", "AVENANT"
  objet: "Achat de matériaux",
  date_marche: "2025-12-06",
  montant: 50000,
  codfour: 1,
  codfam: 1
}
```

### Étape 2 : Ajouter Articles par Lot et Bénéficiaires
```
1. Créer un lot :
POST /api/marches/:id/lots
Body: {
  id_doc: 1,
  nom_lot: "Bizerte",
  prefixe: "B"
}

2. Ajouter articles au lot avec répartition :
PUT /api/lots/:id_lot/articles
Body: {
  articles: [
    {
      id_m_bc: 10, // ID de l'article dans article_marche_bcm
      qte_globale: 100,
      repartition: [
        { id_beneficiaire: 1, qte: 50 }, // dggm
        { id_beneficiaire: 2, qte: 50 }  // eiat
      ]
    }
  ]
}
```

### Étape 3 : Créer une Commande
```
POST /api/commandes
Body: {
  id_marche: 1,
  id_lot: 1,
  id_beneficiaire: 1, // dggm
  reference: "CMD-001",
  date_commande: "2025-12-06",
  observation: "Commande pour lot Bizerte",
  articles: [
    {
      codart: "BR001",
      quantite: 50,
      id_lot_article_benef: 5 // Optionnel : pour traçabilité
    }
  ]
}
```

### Étape 4 : Créer un PV de Réception
```
POST /api/receptions
Body: {
  id_commande: 1,
  reference_bl: "BL-001",
  date_bl: "2025-12-10",
  reference_pv: "PV-001",
  date_reception: "2025-12-10",
  observation: "Réception conforme",
  articles: [
    {
      codart: "BR001",
      quantite: 50,
      id_lot_article_benef: 5
    }
  ]
}
```

### Étape 5 : Générer Fiche de Livraison
```
GET /api/livraisons/:id_reception/fiche
→ Retourne un PDF avec :
  - Informations achat
  - Informations commande
  - Informations lot et bénéficiaire
  - Informations PV réception
  - Tableau détaillé des articles
  - Montant total
  - Signatures
```

## 🔧 À Implémenter (Frontend)

### 1. Services Frontend
Créer/Mettre à jour :
- `achat.service.js` : Gestion achats
- `lot.service.js` : Gestion lots (existant - vérifier)
- `commande.service.js` : Adapter pour lot/bénéficiaire
- `reception.service.js` : Adapter pour lot/bénéficiaire
- `livraison.service.js` : NOUVEAU - Génération fiches

### 2. Pages React

#### Page 1 : Création Achat
- `AchatCreatePage.js` : Formulaire création achat

#### Page 2 : Gestion Articles par Lot
- `AchatArticlesPage.js` :
  - Liste des lots
  - Ajouter articles à chaque lot
  - Répartir quantités aux bénéficiaires

#### Page 3 : Création Commandes
- `CommandeCreatePage.js` :
  - Sélectionner lot
  - Sélectionner bénéficiaire
  - Afficher articles disponibles (depuis lot_article_benef)
  - Créer commande

#### Page 4 : PV Réception
- `ReceptionPage.js` :
  - Sélectionner commande
  - Saisir PV réception
  - Saisir articles reçus (avec validation quantités)

#### Page 5 : Fiche Livraison
- `FicheLivraisonPage.js` :
  - Liste des réceptions
  - Bouton "Générer Fiche"
  - Aperçu/Impression PDF

## 🗄️ Structure Base de Données

### Tables Principales
```
marche_unified (Achats)
  ↓
article_marche_bcm (Articles de l'achat)
  ↓
lot (Emplacements)
  ↓
lot_article (Article dans lot avec qte_globale)
  ↓
lot_article_benef (Répartition aux bénéficiaires)
  ↓
commande (Commandes par lot/bénéficiaire)
  ↓
artcommande (Articles commandés)
  ↓
reception (PV réception)
  ↓
ligne_reception (Articles reçus)
  ↓
fiche_livraison (Fiches générées)
```

## 🚀 Prochaines Étapes

1. **Exécuter les migrations SQL** :
   ```bash
   cd backend
   psql -U raouf -d Gestion_marches -f migrations/005_create_article_marche_bcm.sql
   psql -U raouf -d Gestion_marches -f migrations/006_adapt_commande_for_lot_benef.sql
   psql -U raouf -d Gestion_marches -f migrations/007_adapt_reception_for_lot_benef.sql
   psql -U raouf -d Gestion_marches -f migrations/008_create_fiche_livraison_table.sql
   ```

2. **Tester les APIs backend** avec Postman/Insomnia

3. **Créer les services frontend**

4. **Créer les pages React**

5. **Tester le workflow complet**

## 📝 Notes Importantes

- ⚠️ La table `article_marche_bcm` doit être créée avant d'ajouter des articles
- ⚠️ Les commandes doivent être créées avec `id_lot` et `id_beneficiaire`
- ⚠️ Les quantités reçues ne peuvent pas dépasser les quantités commandées
- ⚠️ La fiche de livraison est générée automatiquement et sauvegardée dans `fiche_livraison`

