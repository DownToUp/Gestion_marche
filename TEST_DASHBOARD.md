# Test du Dashboard - Instructions

## ✅ Corrections appliquées

1. **Requête SQL simplifiée** - Supprimé les références à `quantite_commandee` qui n'existe pas
2. **Sidebar corrigé** - Supprimé `activeClassName` déprécié
3. **Données créées** - 3 marchés avec articles dans la base

## 🧪 Test Maintenant

### Étape 1 : Rafraîchir le navigateur
1. Allez sur http://localhost:3000/dashboard
2. Appuyez sur **Ctrl+Shift+R** (hard refresh)

### Étape 2 : Vérifier la console
1. Appuyez sur **F12**
2. Allez dans l'onglet "Console"
3. Vous devriez voir :
   ```
   🔍 Fetching dashboard stats...
   ✅ Dashboard response: {totalMarches: 3, totalCommandes: ..., ...}
   📊 Rendering dashboard with stats: {...}
   ```

### Étape 3 : Vérifier l'affichage
Le dashboard devrait maintenant afficher :
- **4 KPI cards** en haut
- **Graphique circulaire** (tous les marchés en "Non démarré")
- **Graphique en barres** (tous à 0% pour l'instant)
- **Tableau** avec 3 marchés

## ⚠️ Note Importante

**L'avancement est à 0%** pour tous les marchés car :
- La colonne `quantite_commandee` n'existe pas dans `art_document`
- Pour avoir un vrai suivi, il faut soit :
  1. Ajouter cette colonne à `art_document`
  2. OU calculer depuis la table `artcommande` (commandes passées)

## 🐛 Si le dashboard est toujours vide

**Copiez-moi EXACTEMENT ce que vous voyez dans la console (F12 → Console)**

Exemple de ce que je dois voir :
```
❌ Dashboard error: Error: Request failed with status code 500
Error response: {error: "column 'xxx' does not exist"}
```

OU

```
✅ Dashboard response: {totalMarches: 0, ...}
```

Cela me permettra de comprendre le problème exact.
