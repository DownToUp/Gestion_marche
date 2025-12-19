const http = require('http');

console.log('🧪 Test de l\'API hiérarchique...\n');

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/marches/9/hierarchique',
  method: 'GET',
  headers: {
    'Content-Type': 'application/json'
  }
};

const req = http.request(options, (res) => {
  console.log(`✅ Status: ${res.statusCode}`);

  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    try {
      const response = JSON.parse(data);
      console.log('📊 Réponse reçue:');
      console.log('- Marché:', response.marche?.reference);
      console.log('- Nombre de lots:', response.lots?.length || 0);

      if (response.lots && response.lots.length > 0) {
        console.log('- Premier lot:', response.lots[0].designation);
      }

      console.log('\n🎉 API FONCTIONNELLE !');
      console.log('Vous pouvez maintenant utiliser GET /api/marches/:id/hierarchique');

    } catch (e) {
      console.log('❌ Erreur parsing JSON:', data.substring(0, 200));
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Erreur de connexion:', e.message);
  console.log('Le serveur n\'est probablement pas démarré sur le port 5000');
});

req.setTimeout(5000, () => {
  console.log('⏰ Timeout - Le serveur ne répond pas');
  req.destroy();
});

req.end();