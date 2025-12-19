const http = require('http');

console.log('🧪 Test de l\'API /api/marches/28/articles...\n');

const req = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/marches/28/articles',
  method: 'GET',
  headers: { 'Content-Type': 'application/json' }
}, (res) => {
  console.log(`✅ Status: ${res.statusCode}`);

  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    try {
      const result = JSON.parse(data);
      console.log('📦 Articles récupérés:', result.length);
      if (result.length > 0) {
        console.log('Premier article:', JSON.stringify(result[0], null, 2));
      }
      console.log('\n🎉 API FONCTIONNELLE !');
    } catch (e) {
      console.log('❌ Erreur parsing:', e.message);
      console.log('Données brutes:', data);
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Erreur de connexion:', e.message);
});

req.end();