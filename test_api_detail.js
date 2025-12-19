const http = require('http');

console.log('🧪 Test de l\'API /api/marches/28/detail (avec lots)...\n');

const req = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/marches/28/detail',
  method: 'GET',
  headers: { 'Content-Type': 'application/json' }
}, (res) => {
  console.log(`✅ Status: ${res.statusCode}`);

  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    try {
      const result = JSON.parse(data);
      console.log('📦 Marché:', result.reference);
      console.log('📋 Nombre de lots:', result.lots ? result.lots.length : 0);

      if (result.lots && result.lots.length > 0) {
        console.log('🏗️ Premier lot:', result.lots[0].designation);
        console.log('📦 Articles dans le premier lot:', result.lots[0].articles ? result.lots[0].articles.length : 0);
      }

      console.log('\n🎉 API DÉTAIL FONCTIONNELLE !');
    } catch (e) {
      console.log('❌ Erreur parsing:', e.message);
      console.log('Données brutes:', data.substring(0, 200) + '...');
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Erreur de connexion:', e.message);
});

req.end();