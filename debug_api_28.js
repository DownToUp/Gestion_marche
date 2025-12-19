const http = require('http');

console.log('🔍 Debug de l\'API /api/marches/28/articles qui retourne 400...\n');

const req = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/marches/28/articles',
  method: 'GET',
  headers: { 'Content-Type': 'application/json' }
}, (res) => {
  console.log(`📊 Status: ${res.statusCode}`);
  console.log(`📊 Headers:`, res.headers);

  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    console.log('📦 Données reçues:', data);
    if (data) {
      try {
        const result = JSON.parse(data);
        console.log('📋 Données parsées:', result);
      } catch (e) {
        console.log('❌ Erreur parsing JSON');
      }
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Erreur de connexion:', e.message);
});

req.end();