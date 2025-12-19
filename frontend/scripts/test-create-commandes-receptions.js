const axios = require('axios');

// Configuration via env
const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const TOKEN = process.env.TOKEN || '';
const MARCHE_ID = process.env.MARCHE_ID || '';

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {})
  }
});

async function findMarcheId() {
  if (MARCHE_ID) return MARCHE_ID;
  // Try to get last market created (MC-TEST) as fallback
  try {
    const res = await client.get('/api/marches', { params: { limit: 50 } });
    const list = res.data.marches || res.data || [];
    // Prefer those with reference starting with MC-TEST
    const tester = list.find(m => (m.reference || '').startsWith('MC-TEST')) || list[0];
    return tester ? (tester.id_marche || tester.id) : null;
  } catch (err) {
    console.error('Impossible de lister les marchés:', err.response?.data || err.message);
    return null;
  }
}

async function main() {
  try {
    const marcheId = await findMarcheId();
    if (!marcheId) {
      console.error('Aucun marché spécifié (MARCHE_ID) et impossible de déterminer automatiquement.');
      return;
    }
    console.log('Utilisation du marché id=', marcheId);

    // 1) récupérer lots
    const lotsRes = await client.get(`/api/lots/marche/${marcheId}`);
    const lots = lotsRes.data || [];
    if (!lots || lots.length === 0) {
      console.error('Aucun lot trouvé pour le marché', marcheId);
      return;
    }

    // For each lot, fetch articles and create commandes per beneficiary
    for (const lot of lots) {
      const lotId = lot.id_lot || lot.id;
      console.log('\nTraitement du lot', lot.nom_lot || lotId);
      const artRes = await client.get(`/api/lots/${lotId}/articles`);
      const lotArticles = artRes.data || [];
      if (!lotArticles || lotArticles.length === 0) {
        console.log('  Pas d\'articles pour le lot', lotId);
        continue;
      }

      // Aggregate per beneficiary
      const byBen = {};
      for (const art of lotArticles) {
        const repart = art.repartition || art.repart || [];
        for (const r of repart) {
          const idb = r.id_beneficiaire || r.codbeni || r.id || r.id_benef;
          if (!idb) continue;
          if (!byBen[idb]) byBen[idb] = [];
          byBen[idb].push({ codart: art.codart, quantite: parseFloat(r.qte || 0) || 0 });
        }
      }

      // Create commande + full reception per beneficiary
      for (const [benId, articles] of Object.entries(byBen)) {
        if (!articles || articles.length === 0) continue;
        const reference = `CMD-${lotId}-${benId}-${Date.now()}`;
        const payload = {
          id_marche: marcheId,
          reference,
          date_commande: new Date().toISOString().split('T')[0],
          observation: `Commande automatique pour lot ${lot.nom_lot || lotId}`,
          articles: articles.map(a => ({ codart: a.codart, quantite: a.quantite })),
          id_lot: lotId,
          codbeni: benId
        };

        try {
          const cmdRes = await client.post('/api/commandes', payload);
          const cmd = cmdRes.data || cmdRes.data.commande || cmdRes.data[0] || {};
          const cmdId = cmd.numcommande || cmd.id || cmd.numcommande || (cmdRes.data && cmdRes.data.id) || null;
          console.log('  Commande créée:', reference, 'id=', cmdId || '(id inconnu)');

          // create reception for the created commande (simulate full reception)
          if (cmdId) {
            const recPayload = {
              id_commande: cmdId,
              reference_bl: `BL-${reference}`,
              date_bl: new Date().toISOString().split('T')[0],
              reference_pv: `PV-${reference}`,
              date_reception: new Date().toISOString().split('T')[0],
              observation: 'Réception automatique (test)',
              articles: articles.map(a => ({ codart: a.codart, quantite: a.quantite }))
            };
            try {
              const recRes = await client.post('/api/receptions', recPayload);
              console.log('    Réception créée pour commande', reference, recRes.data || 'OK');
            } catch (err) {
              console.error('    Erreur création réception:', err.response?.data || err.message);
            }
          } else {
            console.warn('  Impossible de créer réception: id commande inconnu');
          }

        } catch (err) {
          console.error('  Erreur création commande pour bénéficiaire', benId, err.response?.data || err.message);
        }
      }
    }

    console.log('\nScript terminé. Vérifiez les commandes/réceptions dans l\'UI du marché', marcheId);

  } catch (err) {
    console.error('Erreur générale du script:', err.response?.data || err.message || err);
  }
}

main();
