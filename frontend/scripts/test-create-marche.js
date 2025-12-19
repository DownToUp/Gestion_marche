const axios = require('axios');

// Configuration
const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const TOKEN = process.env.TOKEN || '';

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {})
  }
});

async function main() {
  try {
    console.log('Test de création de marché démarré...');

    // 1) Récupérer bénéficiaires disponibles
    const benRes = await client.get('/api/beneficiaires');
    const beneficiaires = benRes.data.beneficiaires || benRes.data || [];
    if (beneficiaires.length === 0) {
      console.warn('Aucun bénéficiaire trouvé. Créez des bénéficiaires avant le test.');
    }

    // Helper to find beneficiary by substring or fallback to first
    const findBen = (substr, fallbackIndex = 0) => {
      if (!substr) return beneficiaires[fallbackIndex];
      const found = beneficiaires.find(b => (b.beneficiaire || b.nom || b.nom_beneficiaire || '').toLowerCase().includes(substr.toLowerCase()));
      return found || beneficiaires[fallbackIndex] || null;
    };

    // 2) Récupérer ou créer des articles (sable, gravier)
    let artsRes = await client.get('/api/articles', { params: { limit: 10 } }).catch(() => ({ data: [] }));
    let articles = artsRes.data.articles || artsRes.data || [];

    // Try to find SABLE and GRAVIER_4_15
    const findArticleByCode = code => articles.find(a => (a.codart || a.code || '').toLowerCase().includes(code.toLowerCase()));

    let sable = findArticleByCode('sable');
    let gravier = findArticleByCode('gravier') || findArticleByCode('4/15') || findArticleByCode('4-15');

    // If not found, attempt to create simple articles (may fail depending on backend validation)
    const tryCreateArticle = async (code, designation) => {
      try {
        const res = await client.post('/api/articles', { codart: code, designation });
        console.log('Article créé:', res.data);
        return res.data;
      } catch (err) {
        console.warn('Impossible de créer article', code, err.response?.data || err.message);
        return null;
      }
    };

    if (!sable) sable = await tryCreateArticle('SABLE_01', 'Sable - Carrière');
    if (!gravier) gravier = await tryCreateArticle('GRAVIER_4_15', 'Gravier 4/15 - Carrière');

    if (!sable || !gravier) {
      console.warn('Articles nécessaires manquants. Vous pouvez créer manuellement ou ajuster le script. Continuité limitée.');
    }

    // 3) Créer le marché
    const marchePayload = {
      reference: `MC-TEST-${Date.now()}`,
      objet: 'Achat de sables et graviers (test automatisé)',
      type_achat: 'CONTRAT',
      montant: 0
    };
    const marcheRes = await client.post('/api/marches', marchePayload);
    const marche = marcheRes.data || marcheRes.data.marche || marcheRes.data[0];
    const marcheId = marche.id_marche || marche.id;
    console.log('Marché créé id=', marcheId);

    // 4) Créer lots: Sousse, Bizerte, Tunis
    const lotsToCreate = [
      { nom_lot: 'Sousse', prefixe: 'S' },
      { nom_lot: 'Bizerte', prefixe: 'B' },
      { nom_lot: 'Tunis', prefixe: 'T' }
    ];
    const createdLots = [];
    for (const l of lotsToCreate) {
      const res = await client.post('/api/lots', { id_doc: marcheId, nom_lot: l.nom_lot, prefixe: l.prefixe });
      const lot = res.data || res.data.lot || res.data[0];
      createdLots.push(lot);
      console.log('Lot créé:', lot.nom_lot, 'id=', lot.id_lot || lot.id);
    }

    // 5) Ajouter les articles au marché (qte globale = somme des allocations)
    // Example allocations from your message:
    // - Lot Sousse: SABLE 200 -> DGT 100, EIAT 50, D G G M 50
    // - Lot Bizerte: GRAVIER_4_15 500 -> DGT 250, EIAT 100, EIAA 150
    const benDGT = findBen('dgt');
    const benEIAT = findBen('eiat') || findBen('eiat');
    const benDggm = findBen('dggm') || findBen('dggm');
    const benEIAA = findBen('eiaa') || findBen('eiam') || findBen('eia');

    // Build market-level articles list
    const marketArticlesPayload = [];
    if (sable) marketArticlesPayload.push({ codart: sable.codart || sable.code || sable.id || 'SABLE_01', prix_unitaire: 10.0, qte_demandee: 200 });
    if (gravier) marketArticlesPayload.push({ codart: gravier.codart || gravier.code || gravier.id || 'GRAVIER_4_15', prix_unitaire: 5.0, qte_demandee: 500 });

    for (const art of marketArticlesPayload) {
      try {
        const res = await client.post(`/api/marches/${marcheId}/articles`, art);
        console.log('Article ajouté au marché:', art.codart, res.data || 'OK');
      } catch (err) {
        console.warn('Erreur ajout article marché', art.codart, err.response?.data || err.message);
      }
    }

    // 6) Assigner articles aux lots et sauvegarder via /api/lots/{id}/articles
    // Prepare lot articles payloads
    const getId = (obj) => obj && (obj.id_beneficiaire || obj.codbeni || obj.id || obj.id_beneficiaire || obj.id);

    // Sousse: SABLE 200 => DGT 100, EIAT 50, DGGm 50
    const lotSousse = createdLots.find(x => (x.nom_lot || '').toLowerCase().includes('sousse')) || createdLots[0];
    const lotBizerte = createdLots.find(x => (x.nom_lot || '').toLowerCase().includes('bizerte')) || createdLots[1] || createdLots[0];

    const payloadSousse = {
      articles: [
        {
          codart: sable ? (sable.codart || sable.code || 'SABLE_01') : 'SABLE_01',
          prix_unitaire: 10.0,
          qte_globale: 200,
          repartition: [
            { id_beneficiaire: getId(benDGT) || 1, qte: 100 },
            { id_beneficiaire: getId(benEIAT) || 2, qte: 50 },
            { id_beneficiaire: getId(benDggm) || 3, qte: 50 }
          ]
        }
      ]
    };

    const payloadBizerte = {
      articles: [
        {
          codart: gravier ? (gravier.codart || gravier.code || 'GRAVIER_4_15') : 'GRAVIER_4_15',
          prix_unitaire: 5.0,
          qte_globale: 500,
          repartition: [
            { id_beneficiaire: getId(benDGT) || 1, qte: 250 },
            { id_beneficiaire: getId(benEIAT) || 2, qte: 100 },
            { id_beneficiaire: getId(benEIAA) || 3, qte: 150 }
          ]
        }
      ]
    };

    // Save to API
    try {
      const res1 = await client.post(`/api/lots/${lotSousse.id_lot || lotSousse.id}/articles`, payloadSousse);
      console.log('Articles sauvés pour lot Sousse:', res1.data || 'OK');
    } catch (err) {
      console.error('Erreur sauvegarde articles Sousse:', err.response?.data || err.message);
    }

    try {
      const res2 = await client.post(`/api/lots/${lotBizerte.id_lot || lotBizerte.id}/articles`, payloadBizerte);
      console.log('Articles sauvés pour lot Bizerte:', res2.data || 'OK');
    } catch (err) {
      console.error('Erreur sauvegarde articles Bizerte:', err.response?.data || err.message);
    }

    console.log('\nTest terminé. Consultez la page détail du marché pour vérifier montants et répartitions: /marches/' + marcheId);

  } catch (err) {
    console.error('Erreur globale du script:', err.response?.data || err.message || err);
  }
}

main();
