# Debug Dashboard Vide

## Étapes de débogage

### 1. Vérifier la console du navigateur
1. Ouvrir http://localhost:3000/dashboard
2. Appuyer sur F12 pour ouvrir les DevTools
3. Aller dans l'onglet "Console"
4. Chercher les messages :
   - 🔍 "Fetching dashboard stats..."
   - ✅ "Dashboard response: {...}"
   - ❌ Erreurs éventuelles

### 2. Vérifier l'onglet Network
1. Dans DevTools, aller dans "Network"
2. Rafraîchir la page (F5)
3. Chercher la requête `stats`
4. Cliquer dessus et vérifier :
   - **Status**: Doit être 200
   - **Response**: Doit contenir les données JSON
   - **Headers**: Vérifier que `Authorization: Bearer ...` est présent

### 3. Vérifier le backend
```bash
cd backend
node check_dashboard_data.js
```

Vous devriez voir :
- 📊 Nombre de marchés: 3
- 📦 Nombre d'articles dans art_document: 3
- 📝 Nombre de commandes: (variable)

### 4. Tester l'API directement

Ouvrir dans le navigateur (après login) :
```
http://localhost:5000/api/dashboard/stats
```

Ou utiliser Postman/Insomnia avec :
- URL: `http://localhost:5000/api/dashboard/stats`
- Method: GET
- Headers: `Authorization: Bearer <votre_token>`

### 5. Problèmes courants

#### Erreur 401 (Unauthorized)
- Le token n'est pas valide ou expiré
- Solution : Se déconnecter et se reconnecter

#### Erreur 500 (Server Error)
- Problème dans la requête SQL
- Vérifier les logs du backend dans le terminal

#### Dashboard vide mais pas d'erreur
- Les données existent mais ne s'affichent pas
- Vérifier la console : `stats.marches` devrait contenir un tableau

#### "Aucune donnée disponible"
- L'API retourne `null` ou `undefined`
- Vérifier que le backend est bien démarré

### 6. Forcer le rechargement
1. Vider le cache du navigateur (Ctrl+Shift+Delete)
2. Rafraîchir avec Ctrl+F5
3. Vérifier que le frontend est bien redémarré

### 7. Vérifier les logs backend
Dans le terminal où tourne `nodemon app.js`, chercher :
- `GET /api/dashboard/stats`
- Erreurs SQL éventuelles
