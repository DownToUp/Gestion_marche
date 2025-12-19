const http = require('http');

console.log('🧪 Test de l\'API /api/marches...\n');

const req = http.request({
  hostname: 'localhost',
  port: 5000,
  path: '/api/marches',
  method: 'GET',
  headers: { 'Content-Type': 'application/json' }
}, (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    try {
      const marches = JSON.parse(data);
      console.log(`✅ ${marches.length} marchés trouvés`);
      if (marches.length > 0) {
        const marche = marches[0];
        console.log('📋 Structure du premier marché:');
        Object.keys(marche).forEach(key => {
          console.log(`   ${key}: ${marche[key]}`);
        });
        console.log('\n🔍 ID disponible:', marche.id || marche.id_marche || 'NON TROUVÉ');
      }
    } catch (e) {
      console.log('❌ Erreur parsing:', e.message);
      console.log('Données brutes:', data.substring(0, 500));
    }
  });
});

req.on('error', (e) => {
  console.error('❌ Erreur de connexion:', e.message);
});

req.end();