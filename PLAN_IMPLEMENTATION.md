# Plan d'Implémentation - Workflow Complet Achats → Livraison

## Workflow Métier

```
1. CRÉER UN ACHAT
   └─> marche_unified (type: MARCHE/BCM/AVENANT, référence, etc.)

2. AJOUTER DES ARTICLES PAR LOT ET BÉNÉFICIAIRES
   ├─> article_marche_bcm (articles de l'achat)
   ├─> lot (emplacements: Bizerte, Sousse, etc.)
   ├─> lot_article (article dans un lot avec qte_globale)
   └─> lot_article_benef (répartition aux bénéficiaires)

3. CRÉER DES COMMANDES PAR LOT ET BÉNÉFICIAIRE
   ├─> commande (liée au lot et bénéficiaire)
   └─> artcommande (articles commandés avec quantités)

4. CRÉER UN PV DE RÉCEPTION
   ├─> reception / pv_reception (par bénéficiaire)
   └─> ligne_reception (articles reçus)

5. GÉNÉRER FICHE DE LIVRAISON COMPLÈTE
   └─> PDF avec: N° Commande, PV Réception, Détails articles, Bénéficiaire, Lot
```

## Structure des Tables

### Tables Existantes à Utiliser
- `marche_unified` : Achats (MARCHE, BCM, AVENANT)
- `article_marche_bcm` : Articles des achats
- `lot` : Emplacements géographiques
- `lot_article` : Articles dans les lots
- `lot_article_benef` : Répartition aux bénéficiaires
- `commande` : Commandes (à adapter pour lot/bénéficiaire)
- `artcommande` : Articles commandés
- `reception` / `pv_reception` : PV de réception
- `ligne_reception` : Articles reçus

### Tables à Créer/Adapter
- `commande` : Ajouter `id_lot` et `id_beneficiaire`
- `fiche_livraison` : Table pour stocker les fiches générées

## Implémentation Backend

### 1. Controllers à Créer/Modifier

#### `marche.controller.js` (existant - à adapter)
- ✅ `createMarche` : Créer un achat
- ✅ `addArticleToMarche` : Ajouter article → `article_marche_bcm`
- ⚠️ À modifier pour utiliser `article_marche_bcm` au lieu de `marche_details`

#### `lot.controller.js` (existant - OK)
- ✅ `createLot` : Créer un lot
- ✅ `getLotsByMarche` : Liste des lots d'un achat
- ✅ `saveLotArticles` : Sauvegarder articles avec répartition bénéficiaires

#### `commande.controller.js` (existant - à adapter)
- ⚠️ `createCommande` : À modifier pour inclure `id_lot` et `id_beneficiaire`
- ⚠️ `getCommandesByLot` : Nouveau - Commandes d'un lot
- ⚠️ `getCommandesByBeneficiaire` : Nouveau - Commandes d'un bénéficiaire
- ⚠️ `getCommandesByLotAndBeneficiaire` : Nouveau - Commandes filtrées

#### `reception.controller.js` (existant - à adapter)
- ⚠️ `createReception` : À adapter pour lier au lot et bénéficiaire
- ✅ `getReceptionDetail` : Détail d'une réception

#### `livraison.controller.js` (NOUVEAU)
- `generateFicheLivraison` : Générer PDF fiche de livraison complète
- `getFicheLivraison` : Récupérer une fiche générée

### 2. Routes API

```
POST   /api/marches                    → Créer un achat
POST   /api/marches/:id/articles       → Ajouter article à l'achat
GET    /api/marches/:id/lots           → Liste des lots
POST   /api/marches/:id/lots            → Créer un lot
PUT    /api/lots/:id/articles           → Sauvegarder articles du lot

POST   /api/commandes                  → Créer commande (avec lot + bénéficiaire)
GET    /api/commandes/lot/:id_lot       → Commandes d'un lot
GET    /api/commandes/beneficiaire/:id  → Commandes d'un bénéficiaire
GET    /api/commandes/lot/:id_lot/beneficiaire/:id_benef → Commandes filtrées

POST   /api/receptions                  → Créer PV réception
GET    /api/receptions/commande/:id     → Réceptions d'une commande

GET    /api/livraisons/:id/fiche        → Générer fiche de livraison PDF
GET    /api/livraisons/:id              → Détails fiche de livraison
```

## Implémentation Frontend

### 1. Pages/Composants

#### Page 1 : Création d'Achat
- `AchatCreatePage.js` : Formulaire création achat (type, référence, etc.)

#### Page 2 : Gestion Articles par Lot
- `AchatArticlesPage.js` : 
  - Sélectionner/Créer des lots
  - Ajouter articles à chaque lot
  - Répartir quantités aux bénéficiaires

#### Page 3 : Création Commandes
- `CommandeCreatePage.js` :
  - Sélectionner lot
  - Sélectionner bénéficiaire
  - Sélectionner articles disponibles (depuis lot_article_benef)
  - Créer commande

#### Page 4 : PV de Réception
- `ReceptionPage.js` :
  - Sélectionner commande
  - Saisir PV réception
  - Saisir articles reçus

#### Page 5 : Fiche de Livraison
- `FicheLivraisonPage.js` :
  - Sélectionner réception
  - Générer/Imprimer fiche complète PDF

### 2. Services Frontend

- `achat.service.js` : Gestion achats
- `lot.service.js` : Gestion lots
- `commande.service.js` : Gestion commandes (adapté)
- `reception.service.js` : Gestion réceptions (adapté)
- `livraison.service.js` : Génération fiches

## Format Fiche de Livraison PDF

### Contenu
1. **En-tête**
   - Logo (si disponible)
   - Titre "FICHE DE LIVRAISON"
   - Date de génération

2. **Informations Achat**
   - Type d'achat (MARCHE/BCM/AVENANT)
   - Référence
   - Fournisseur
   - Date achat

3. **Informations Commande**
   - N° Commande
   - Date commande
   - Lot
   - Bénéficiaire

4. **Informations PV Réception**
   - N° PV
   - Date réception
   - Référence BL

5. **Détails Articles**
   - Tableau : Article | Quantité commandée | Quantité reçue | Prix unitaire | Total

6. **Totaux**
   - Montant total commandé
   - Montant total reçu

7. **Pied de page**
   - Signatures (Bénéficiaire, Fournisseur)
   - Observations

## Étapes d'Implémentation

### Phase 1 : Base de données
- [ ] Créer migration `article_marche_bcm` si manquante
- [ ] Adapter table `commande` (ajouter `id_lot`, `id_beneficiaire`)
- [ ] Créer table `fiche_livraison` (optionnel - pour historique)

### Phase 2 : Backend - Controllers
- [ ] Adapter `marche.controller.js` pour utiliser `article_marche_bcm`
- [ ] Adapter `commande.controller.js` pour lot/bénéficiaire
- [ ] Adapter `reception.controller.js` pour lot/bénéficiaire
- [ ] Créer `livraison.controller.js` avec génération PDF

### Phase 3 : Backend - Routes
- [ ] Créer routes commandes par lot/bénéficiaire
- [ ] Créer routes réceptions
- [ ] Créer routes livraisons

### Phase 4 : Frontend - Services
- [ ] Adapter services existants
- [ ] Créer `livraison.service.js`

### Phase 5 : Frontend - Pages
- [ ] Page création achat
- [ ] Page gestion articles par lot
- [ ] Page création commandes
- [ ] Page PV réception
- [ ] Page fiche livraison

### Phase 6 : Génération PDF
- [ ] Template fiche de livraison
- [ ] Intégration jsPDF/jspdf-autotable
- [ ] Tests génération

