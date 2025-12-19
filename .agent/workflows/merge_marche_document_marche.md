---
description: Fusionner les tables `marche` et `document_marche` en une table unifiée
---

# Étapes pour fusionner les tables dans la base de données

1. **Créer la migration**
   - Le fichier de migration a déjà été créé : `backend/migrations/merge_marche_document_marche.sql`.
   - Vérifiez que le contenu correspond à vos besoins (colonnes, types, contraintes).

2. **Appliquer la migration**
   - Si vous utilisez PostgreSQL directement, exécutez :
   ```bash
   psql -U <votre_user> -d <votre_base> -f backend/migrations/merge_marche_document_marche.sql
   ```
   - Si vous utilisez un outil de migration (ex. `knex`, `sequelize-cli`), ajoutez le fichier à votre répertoire de migrations et lancez :
   ```bash
   npm run migrate   # ou la commande spécifique à votre outil
   ```

3. **Vérifier la création de la table**
   - Connectez‑vous à la base et exécutez :
   ```sql
   SELECT * FROM marche_unified LIMIT 5;
   ```
   - Assurez‑vous que les données des deux tables d’origine ont bien été copiées.

4. **Mettre à jour le code backend**
   - Recherchez les références aux anciennes tables (`marche`, `document_marche`).
   - Remplacez‑les par `marche_unified` dans vos requêtes SQL ou modèles ORM.
   - Exemple :
   ```js
   // Avant
   const rows = await db.query('SELECT * FROM marche WHERE id_marche = $1', [id]);
   // Après
   const rows = await db.query('SELECT * FROM marche_unified WHERE id = $1', [id]);
   ```

5. **Tester l’application**
   - Lancez le serveur backend (`npm start` dans `backend`).
   - Vérifiez que les pages qui affichent les marchés fonctionnent correctement.
   - Exécutez les tests existants (`npm test`).

6. **Nettoyage (optionnel)**
   - Si tout fonctionne, vous pouvez supprimer les anciennes tables :
   ```sql
   DROP TABLE IF EXISTS document_marche CASCADE;
   DROP TABLE IF EXISTS marche CASCADE;
   ```
   - Sinon, conservez‑les pendant une période de transition.

---

**Remarque** : Cette migration ne supprime pas les tables d’origine par défaut. Décommentez les lignes `DROP TABLE` dans le fichier SQL uniquement après avoir confirmé que la migration s’est déroulée avec succès.
