const http = require('http');

console.log('🧪 Test de connectivité Frontend ↔ Backend...\n');

const req = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/marches',
  method: 'GET',
  headers: { 'Content-Type': 'application/json' }
}, (res) => {
  console.log(`✅ Backend répond - Status: ${res.statusCode}`);

  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    try {
      const marches = JSON.parse(data);
      console.log(`📊 ${marches.length} marchés récupérés`);
      console.log('\n🎉 CONNEXION RÉUSSIE !');
      console.log('Le frontend devrait maintenant pouvoir communiquer avec le backend.');
    } catch (e) {
      console.log('❌ Erreur parsing JSON:', e.message);
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Erreur de connexion:', e.message);
  console.log('Vérifiez que le serveur backend fonctionne sur le port 5000');
});

req.end();