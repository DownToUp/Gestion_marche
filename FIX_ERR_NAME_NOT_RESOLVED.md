# Fix ERR_NAME_NOT_RESOLVED

## Diagnostic

L'erreur `ERR_NAME_NOT_RESOLVED` sur la ligne 40:1 indique que le navigateur essaie de charger une ressource avec une URL invalide.

## Solutions

### 1. Vérifier que le backend tourne
```bash
# Dans le terminal backend, vous devriez voir:
🚀 Serveur Express lancé sur le port 5000
```

### 2. Tester l'API manuellement
Ouvrez dans le navigateur (après login):
```
http://localhost:5000/api/dashboard/stats
```

Vous devriez voir du JSON, pas une erreur.

### 3. Vérifier la console Network
1. F12 → Onglet "Network"
2. Rafraîchir la page
3. Chercher la requête qui échoue
4. Regarder l'URL exacte

### 4. Vider le cache
1. Ctrl+Shift+Delete
2. Cocher "Cached images and files"
3. Cliquer "Clear data"
4. Rafraîchir avec Ctrl+F5

### 5. Redémarrer les serveurs
```bash
# Terminal backend
Ctrl+C
npm start

# Terminal frontend  
Ctrl+C
npm start
```

## Si ça ne marche toujours pas

Copiez-moi:
1. L'URL exacte qui échoue (visible dans Network tab)
2. Le message d'erreur complet de la console
