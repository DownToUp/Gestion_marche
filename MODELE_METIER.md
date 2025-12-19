# Modèle Métier - Gestion de Marchés

## Vue d'ensemble

Le système gère trois types d'achats :
- **MARCHE** : Marché public
- **BCM** : Bon de Commande Marché
- **AVENANT** : Avenant à un marché existant

## Structure des données

### 1. Achats (marche_unified)

Table centrale qui stocke tous les types d'achats :
- `id` : Identifiant unique
- `reference` : Référence du marché/BCM/Avenant
- `type_achat` : 'MARCHE', 'BCM', ou 'AVENANT'
- `objet` : Objet de l'achat
- `date_marche` : Date de création
- `montant` : Montant total
- `fournisseur` : Nom du fournisseur
- `code_famille` : Famille d'articles
- `etat_de_marche` : État (en_cours, terminé, etc.)

### 2. Articles liés aux achats (article_marche_bcm)

Table qui stocke les articles associés à chaque achat :
- `id_m_bc` : Identifiant unique (PK)
- `id_marche` : Référence vers marche_unified(id)
- `codart` : Code article (FK vers article)
- `prix` : Prix unitaire
- `unite` : Unité de mesure
- Autres colonnes selon besoins

**Principe** : Un achat (marché/BCM/avenant) contient plusieurs articles stockés dans cette table.

### 3. Lots (lot)

Les lots représentent des **emplacements géographiques** (ex: Bizerte, Sousse) :
- `id_lot` : Identifiant unique
- `id_marche` : Référence vers marche_unified(id)
- `nom_lot` : Nom du lot (ex: "Bizerte", "Sousse")
- `prefixe` : Préfixe pour générer la référence
- `ref_lot` : Référence du lot (ex: "B-REF-MARCHE-001")

**Principe** : Un achat peut avoir plusieurs lots (emplacements).

### 4. Articles dans les lots (lot_article)

Lien entre un lot et un article de l'achat :
- `id_lot_article` : Identifiant unique
- `id_lot` : Référence vers lot(id_lot)
- `id_m_bc` : Référence vers article_marche_bcm(id_m_bc)
- `qte_globale` : Quantité totale de l'article dans ce lot

**Principe** : Un article d'un achat peut être réparti dans plusieurs lots avec des quantités différentes.

### 5. Répartition aux bénéficiaires (lot_article_benef)

Allocation des quantités d'articles aux bénéficiaires dans chaque lot :
- `id_lot_article_benef` : Identifiant unique
- `id_lot_article` : Référence vers lot_article(id_lot_article)
- `id_beneficiaire` : Référence vers beneficiaire(codbeni)
- `qte_affectee` : Quantité allouée à ce bénéficiaire

**Principe** : La quantité globale d'un article dans un lot est divisée entre plusieurs bénéficiaires.

## Exemple concret

### Scénario : Marché avec briques

**Achat** : Marché M-001
- Type : MARCHE
- Montant : 50,000 DT

**Article** : Brique (codart: BR001)
- Stocké dans `article_marche_bcm` avec id_m_bc = 10

**Lot 1 : Bizerte**
- `lot` : id_lot = 1, nom_lot = "Bizerte"
- `lot_article` : id_lot_article = 1, id_m_bc = 10, qte_globale = 100
- `lot_article_benef` :
  - dggm : 50 unités
  - eiat : 50 unités
  - dgt : 50 unités
  - ieiam : 50 unités
  - Total : 200 unités (mais qte_globale = 100, donc il y a une incohérence à corriger)

**Lot 2 : Sousse**
- `lot` : id_lot = 2, nom_lot = "Sousse"
- `lot_article` : id_lot_article = 2, id_m_bc = 10, qte_globale = 200
- `lot_article_benef` :
  - dgt : 100 unités
  - dggm : 100 unités
  - Total : 200 unités ✓

## Flux de données

```
marche_unified (Achat)
    ↓
article_marche_bcm (Articles de l'achat)
    ↓
lot (Emplacements géographiques)
    ↓
lot_article (Article dans un lot avec quantité globale)
    ↓
lot_article_benef (Répartition aux bénéficiaires)
```

## Règles métier importantes

1. **Un article peut être dans plusieurs lots** du même achat avec des quantités différentes
2. **La somme des qte_affectee dans lot_article_benef doit égaler qte_globale dans lot_article**
3. **Un lot appartient à un seul achat** (id_marche)
4. **Un article_marche_bcm appartient à un seul achat** (id_marche)
5. **Les bénéficiaires sont réutilisables** dans différents lots et achats

## Tables de référence

- `article` : Catalogue d'articles
- `beneficiaire` : Liste des bénéficiaires (dggm, eiat, dgt, ieiam, etc.)
- `fournisseur` : Liste des fournisseurs
- `famille` : Catégories d'articles

