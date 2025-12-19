# Architecture des Achats - Gestion par Lots et Bénéficiaires

## Vue d'ensemble du flux

Votre système gère les achats (MARCHE, BCM, AVENANT) avec une répartition géographique par **lots** et une allocation aux **bénéficiaires**.

## Structure complète

```
┌─────────────────────────────────────────────────────────────┐
│                    marche_unified                            │
│  (Achat: MARCHE / BCM / AVENANT)                            │
│  - id, reference, type_achat, objet, montant, etc.          │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ 1:N
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              article_marche_bcm                              │
│  (Articles de l'achat)                                       │
│  - id_m_bc, id_marche, codart, prix, unite                  │
│  - Un article peut être dans plusieurs lots                  │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ 1:N (via lot_article)
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                    lot                                      │
│  (Emplacement géographique: Bizerte, Sousse, etc.)          │
│  - id_lot, id_marche, nom_lot, prefixe, ref_lot            │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ 1:N
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                 lot_article                                 │
│  (Article dans un lot avec quantité globale)                │
│  - id_lot_article, id_lot, id_m_bc, qte_globale            │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ 1:N
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              lot_article_benef                              │
│  (Répartition aux bénéficiaires)                            │
│  - id_lot_article_benef, id_lot_article,                   │
│    id_beneficiaire, qte_affectee                            │
│  - La somme des qte_affectee = qte_globale                 │
└─────────────────────────────────────────────────────────────┘
```

## Exemple détaillé : Marché avec briques

### Étape 1 : Créer l'achat
```sql
INSERT INTO marche_unified (reference, type_achat, objet, ...)
VALUES ('M-001', 'MARCHE', 'Achat de matériaux de construction', ...);
-- id = 1
```

### Étape 2 : Ajouter l'article "Brique" à l'achat
```sql
INSERT INTO article_marche_bcm (id_marche, codart, prix, unite)
VALUES (1, 'BR001', 2.50, 'unité');
-- id_m_bc = 10
```

### Étape 3 : Créer les lots (emplacements)
```sql
-- Lot Bizerte
INSERT INTO lot (id_marche, nom_lot, prefixe, ref_lot)
VALUES (1, 'Bizerte', 'B', 'B-M-001');
-- id_lot = 1

-- Lot Sousse
INSERT INTO lot (id_marche, nom_lot, prefixe, ref_lot)
VALUES (1, 'Sousse', 'S', 'S-M-001');
-- id_lot = 2
```

### Étape 4 : Ajouter l'article dans les lots avec quantités
```sql
-- Article dans lot Bizerte : 100 unités
INSERT INTO lot_article (id_lot, id_m_bc, qte_globale)
VALUES (1, 10, 100);
-- id_lot_article = 1

-- Article dans lot Sousse : 200 unités
INSERT INTO lot_article (id_lot, id_m_bc, qte_globale)
VALUES (2, 10, 200);
-- id_lot_article = 2
```

### Étape 5 : Répartir aux bénéficiaires

**Lot Bizerte (100 unités totales) :**
```sql
-- dggm : 50 unités
INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
VALUES (1, (SELECT codbeni FROM beneficiaire WHERE beneficiaire = 'dggm'), 50);

-- eiat : 50 unités
INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
VALUES (1, (SELECT codbeni FROM beneficiaire WHERE beneficiaire = 'eiat'), 50);

-- dgt : 50 unités
INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
VALUES (1, (SELECT codbeni FROM beneficiaire WHERE beneficiaire = 'dgt'), 50);

-- ieiam : 50 unités
INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
VALUES (1, (SELECT codbeni FROM beneficiaire WHERE beneficiaire = 'ieiam'), 50);
```

⚠️ **Note** : Ici la somme (200) dépasse qte_globale (100). Il faut corriger pour que la somme = 100.

**Lot Sousse (200 unités totales) :**
```sql
-- dgt : 100 unités
INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
VALUES (2, (SELECT codbeni FROM beneficiaire WHERE beneficiaire = 'dgt'), 100);

-- dggm : 100 unités
INSERT INTO lot_article_benef (id_lot_article, id_beneficiaire, qte_affectee)
VALUES (2, (SELECT codbeni FROM beneficiaire WHERE beneficiaire = 'dggm'), 100);
```

## Règles de validation

1. **Cohérence des quantités** :
   ```sql
   -- Pour chaque lot_article, vérifier que :
   SELECT id_lot_article, qte_globale, SUM(qte_affectee) as total_affecte
   FROM lot_article la
   LEFT JOIN lot_article_benef lab ON la.id_lot_article = lab.id_lot_article
   GROUP BY id_lot_article, qte_globale
   HAVING qte_globale != COALESCE(SUM(qte_affectee), 0);
   ```

2. **Un article peut être dans plusieurs lots** du même achat avec des quantités différentes

3. **Un lot appartient à un seul achat**

4. **Les bénéficiaires sont réutilisables** dans différents lots et achats

## Workflow recommandé

1. **Créer l'achat** → `marche_unified`
2. **Ajouter les articles** → `article_marche_bcm`
3. **Créer les lots** → `lot`
4. **Associer articles aux lots** → `lot_article` (avec qte_globale)
5. **Répartir aux bénéficiaires** → `lot_article_benef` (vérifier que somme = qte_globale)

## Points d'attention

- ⚠️ Actuellement, `addArticleToMarche` insère dans `marche_details` au lieu de `article_marche_bcm`
- ⚠️ Il faut synchroniser ou migrer les données de `marche_details` vers `article_marche_bcm`
- ⚠️ Vérifier que la table `article_marche_bcm` existe dans votre base de données

