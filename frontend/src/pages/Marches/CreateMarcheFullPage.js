import React, { useState, useEffect } from 'react';
import { Container, Card, Button, Form, Row, Col, Table, Alert, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import * as marcheService from '../../services/marche.service';
import * as lotService from '../../services/lot.service';
import * as articleService from '../../services/article.service';
import * as beneficiaireService from '../../services/beneficiaire.service';

const CreateMarcheFullPage = () => {
    const navigate = useNavigate();

    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Marche data
    const [marcheData, setMarcheData] = useState({ reference: '', objet: '', date_marche: new Date().toISOString().split('T')[0], type_achat: 'CONTRAT', codfour: '', codfam: '' });
    const [createdMarche, setCreatedMarche] = useState(null);

    // Lots
    const [lots, setLots] = useState([]);
    const [newLot, setNewLot] = useState({ nom_lot: '', prefixe: '' });

    // Articles for marché
    const [availableArticles, setAvailableArticles] = useState([]);
    const [marketArticles, setMarketArticles] = useState([]); // items added to marché

    // Beneficiaires for repartition
    const [beneficiaires, setBeneficiaires] = useState([]);

    useEffect(() => {
        // Load articles and beneficiaires for selection
        const load = async () => {
            try {
                setLoading(true);
                const [artsRes, bensRes] = await Promise.all([
                    articleService.getAllArticles({ limit: 1000 }),
                    beneficiaireService.getAllBeneficiaires()
                ]);
                setAvailableArticles(artsRes.data || []);
                setBeneficiaires(bensRes.data.beneficiaires || bensRes.data || []);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const createMarche = async () => {
        setError('');
        try {
            setLoading(true);
            const res = await marcheService.createMarche(marcheData);
            const marche = res.data || res.data.marche || res.data[0];
            setCreatedMarche(marche);
            setStep(2);
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Erreur création marché');
        } finally {
            setLoading(false);
        }
    };

    const addLot = async () => {
        if (!createdMarche) { setError('Créez d\'abord le marché'); return; }
        if (!newLot.nom_lot || !newLot.prefixe) { setError('Remplir nom et préfixe du lot'); return; }
        try {
            setLoading(true);
            const res = await lotService.createLot({ id_doc: createdMarche.id_marche || createdMarche.id, nom_lot: newLot.nom_lot, prefixe: newLot.prefixe });

            if (res.data.existing) {
                // Lot already exists, show message
                setError(res.data.message || 'Un lot avec ce nom existe déjà pour ce marché.');
            } else {
                // New lot created successfully
                const lot = res.data || res.data.lot || res.data[0];
                setLots(prev => [...prev, lot]);
                setNewLot({ nom_lot: '', prefixe: '' });
            }
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Erreur création lot');
        } finally { setLoading(false); }
    };

    const addArticleToMarche = async (article) => {
        if (!createdMarche) { setError('Créez d\'abord le marché'); return; }
        try {
            setLoading(true);
            // article: { codart, prix_unitaire, qte }
            await marcheService.addArticleToMarche(createdMarche.id_marche || createdMarche.id, { codart: article.codart, prix_unitaire: article.prix_unitaire, qte_demandee: article.qte });
            // refresh bcm articles to get id_m_bc when needed
            setMarketArticles(prev => [...prev, article]);
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Erreur ajout article');
        } finally { setLoading(false); }
    };

    const saveLotArticles = async (lot) => {
        // Build articles for this lot using marketArticles selections where repartition is provided
        try {
            setLoading(true);
            // Get bcm articles to map codart -> id_m_bc
            const bcmRes = await marcheService.getMarcheBcmArticles(createdMarche.id_marche || createdMarche.id);
            const bcmList = bcmRes.data || [];
            // Validate repartition sums and prepare payload
            const articlesForLot = [];
            for (const a of (lot.articles || [])) {
                const qte_globale = parseFloat(a.qte_globale || 0) || 0;
                const pu = parseFloat(a.prix_unitaire || a.prix || 0) || 0;
                const repart = (a.repartition || []).map(r => ({ id_beneficiaire: r.id_beneficiaire, qte: parseFloat(r.qte) || 0 }));

                const sumRepart = repart.reduce((s, r) => s + (r.qte || 0), 0);
                if (Math.abs(sumRepart - qte_globale) > 0.0001) {
                    setError(`La somme des répartitions (${sumRepart}) pour l'article ${a.codart} dans le lot ${lot.nom_lot} ne correspond pas à la quantité globale (${qte_globale}).`);
                    setLoading(false);
                    return;
                }

                const bcm = bcmList.find(b => b.codart === a.codart);
                articlesForLot.push({
                    id_m_bc: bcm ? bcm.id_m_bc : null,
                    codart: a.codart,
                    designation: a.designation || a.codart,
                    prix_unitaire: pu,
                    unite: a.unite || '',
                    qte_globale: qte_globale,
                    repartition: repart
                });
            }

            await lotService.saveLotArticles(lot.id_lot, articlesForLot);
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Erreur sauvegarde articles lot');
        } finally { setLoading(false); }
    };

    // Compute totals for a lot: total per article and aggregated total_lot
    const computeLotTotals = (lot) => {
        const articles = (lot.articles || []);
        const articlesWithMontant = articles.map(a => {
            const qte = parseFloat(a.qte_globale || 0) || 0;
            const pu = parseFloat(a.prix_unitaire || a.prix || 0) || 0;
            const montant = qte * pu;
            const repart = (a.repartition || []).map(r => ({ ...r, qte: parseFloat(r.qte || 0) || 0, montant: (parseFloat(r.qte || 0) || 0) * pu }));
            return { ...a, qte_globale: qte, prix_unitaire: pu, montant, repartition: repart };
        });
        const total_lot = articlesWithMontant.reduce((s, a) => s + (a.montant || 0), 0);
        return { articles: articlesWithMontant, total_lot };
    };

    // Aggregate totals per beneficiary across all lots
    const computeBeneficiaryTotals = (lotsList) => {
        const totals = {}; // id_benef -> { qte, montant }
        for (const lot of (lotsList || [])) {
            const { articles } = computeLotTotals(lot);
            for (const art of articles) {
                for (const r of (art.repartition || [])) {
                    const idb = r.id_beneficiaire;
                    if (!totals[idb]) totals[idb] = { qte: 0, montant: 0 };
                    totals[idb].qte += (r.qte || 0);
                    totals[idb].montant += (r.montant || 0);
                }
            }
        }
        return totals;
    };

    const finish = () => {
        // redirect to marché detail
        const id = createdMarche?.id_marche || createdMarche?.id;
        if (id) navigate(`/marches/${id}`);
    };

    return (
        <Container fluid className="mt-4">
            <Card>
                <Card.Header>
                    <h4>Création complète d'un Marché (Marché → Lots → Articles → Répartition)</h4>
                </Card.Header>
                <Card.Body>
                    {error && <Alert variant="danger" onClose={() => setError('')} dismissible>{error}</Alert>}

                    {step === 1 && (
                        <div>
                            <h5>1) Informations du Marché</h5>
                            <Form>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-2">
                                            <Form.Label>Référence</Form.Label>
                                            <Form.Control value={marcheData.reference} onChange={e => setMarcheData({...marcheData, reference: e.target.value})} />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-2">
                                            <Form.Label>Type</Form.Label>
                                            <Form.Select value={marcheData.type_achat} onChange={e => setMarcheData({...marcheData, type_achat: e.target.value})}>
                                                <option value="CONTRAT">CONTRAT</option>
                                                <option value="BCM">BCM</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                </Row>
                                <Form.Group className="mb-2">
                                    <Form.Label>Objet</Form.Label>
                                    <Form.Control value={marcheData.objet} onChange={e => setMarcheData({...marcheData, objet: e.target.value})} />
                                </Form.Group>
                                <div className="d-flex gap-2">
                                    <Button onClick={createMarche} disabled={loading}>{loading ? <Spinner size="sm" animation="border" /> : 'Créer le Marché'}</Button>
                                    <Button variant="secondary" onClick={() => navigate('/marches')}>Annuler</Button>
                                </div>
                            </Form>
                        </div>
                    )}

                    {step === 2 && (
                        <div>
                            <h5>2) Lots (créez un ou plusieurs lots)</h5>
                            <Form className="mb-3">
                                <Row>
                                    <Col md={6}>
                                        <Form.Control placeholder="Nom du lot" value={newLot.nom_lot} onChange={e => setNewLot({...newLot, nom_lot: e.target.value})} />
                                    </Col>
                                    <Col md={3}>
                                        <Form.Control placeholder="Préfixe" value={newLot.prefixe} onChange={e => setNewLot({...newLot, prefixe: e.target.value.toUpperCase()})} />
                                    </Col>
                                    <Col md={3}>
                                        <Button onClick={addLot} disabled={loading}>{loading ? '...' : 'Ajouter Lot'}</Button>
                                    </Col>
                                </Row>
                            </Form>

                            <Table striped bordered>
                                <thead><tr><th>Nom</th><th>Préfixe</th><th>Actions</th></tr></thead>
                                <tbody>
                                    {lots.map(l => (
                                        <tr key={l.id_lot || l.id}>
                                            <td>{l.nom_lot}</td>
                                            <td>{l.prefixe}</td>
                                            <td><Button size="sm" onClick={() => setStep(3)}>Gérer articles du lot</Button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                            <div className="d-flex gap-2">
                                <Button onClick={() => setStep(3)} disabled={lots.length===0}>Suivant : Articles</Button>
                                <Button variant="outline-secondary" onClick={() => setStep(1)}>Précédent</Button>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div>
                            <h5>3) Articles & répartition par lot</h5>
                            <p className="text-muted">Ajoutez d'abord les articles au marché, puis assignez-les aux lots avec répartition.</p>

                            <Card className="mb-3 p-2">
                                <Row>
                                    <Col md={6}>
                                        <Form.Select onChange={e => { const cod = e.target.value; const art = availableArticles.find(a=>a.codart===cod); if(art) setMarketArticles(prev=>[...prev,{codart:art.codart,designation:art.designation,prix_unitaire:0,qte:0}]) }}>
                                            <option value="">-- Ajouter un article au marché --</option>
                                            {availableArticles.map(a=> <option key={a.codart} value={a.codart}>{a.codart} - {a.designation}</option>)}
                                        </Form.Select>
                                    </Col>
                                </Row>
                            </Card>

                            <Table striped bordered>
                                <thead><tr><th>Code</th><th>Désignation</th><th>PU</th><th>Qté</th><th>Actions</th></tr></thead>
                                <tbody>
                                    {marketArticles.map((a, idx)=> (
                                        <tr key={idx}>
                                            <td>{a.codart}</td>
                                            <td>{a.designation}</td>
                                            <td><Form.Control type="number" value={a.prix_unitaire} onChange={e=>{ const v=e.target.value; setMarketArticles(prev=>{ const c=[...prev]; c[idx].prix_unitaire=v; return c; })}} /></td>
                                            <td><Form.Control type="number" value={a.qte} onChange={e=>{ const v=e.target.value; setMarketArticles(prev=>{ const c=[...prev]; c[idx].qte=v; return c; })}} /></td>
                                            <td>
                                                <Button size="sm" onClick={() => addArticleToMarche(a)}>Ajouter au marché</Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>

                            <h6>Assigner aux lots</h6>
                            {lots.map((l, li) => (
                                <Card className="mb-2" key={l.id_lot || l.id}>
                                    <Card.Header><strong>Lot: {l.nom_lot}</strong></Card.Header>
                                    <Card.Body>
                                        <Table size="sm">
                                            <thead><tr><th>Article</th><th>Qté pour lot</th><th>Répartition (bénéficiaire:qté)</th></tr></thead>
                                            <tbody>
                                                {(l.articles || []).concat([]).map((art, ai)=> (
                                                    <tr key={ai}><td>{art.codart}</td><td>{art.qte_globale}</td><td>{(art.repartition||[]).map(r=>`${r.id_beneficiaire}:${r.qte}`).join(', ')}</td></tr>
                                                ))}
                                                {marketArticles.map((ma, mi)=> (
                                                    <tr key={`m-${mi}`}>
                                                        <td>{ma.codart}</td>
                                                        <td>
                                                            <Form.Control type="number" placeholder="qté pour ce lot" onChange={e=>{
                                                                const v = e.target.value;
                                                                setLots(prev=>{
                                                                    const copy = [...prev];
                                                                    copy[li] = copy[li] || { ...l, articles: [] };
                                                                    const existing = copy[li].articles || [];
                                                                    const idx = existing.findIndex(x=>x.codart===ma.codart);
                                                                    if(idx===-1) existing.push({ codart: ma.codart, designation: ma.designation, prix_unitaire: ma.prix_unitaire || 0, qte_globale: v, repartition: [] });
                                                                    else existing[idx].qte_globale = v;
                                                                    copy[li].articles = existing;
                                                                    return copy;
                                                                })
                                                            }} />
                                                        </td>
                                                        <td>
                                                            <Form.Control placeholder="ex: id1:10,id2:5" onBlur={e=>{
                                                                const txt = e.target.value.trim();
                                                                if(!txt) return;
                                                                const entries = txt.split(',').map(pair=>{ const [id,q]=pair.split(':'); return { id_beneficiaire: parseInt(id), qte: parseFloat(q) }; });
                                                                setLots(prev=>{
                                                                    const copy = [...prev];
                                                                    copy[li] = copy[li] || { ...l, articles: [] };
                                                                    const existing = copy[li].articles || [];
                                                                    const idx = existing.findIndex(x=>x.codart===ma.codart);
                                                                    if(idx===-1) existing.push({ codart: ma.codart, designation: ma.designation, prix_unitaire: ma.prix_unitaire || 0, qte_globale: 0, repartition: entries });
                                                                    else existing[idx].repartition = entries;
                                                                    copy[li].articles = existing;
                                                                    return copy;
                                                                })
                                                            }} />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>

                                        {/* Calculs et affichage des totaux pour ce lot */}
                                        {l && (
                                            (() => {
                                                const computed = computeLotTotals(l);
                                                return (
                                                    <div className="mt-2">
                                                        <Table size="sm" striped bordered>
                                                            <thead><tr><th>Article</th><th className="text-end">Qté</th><th className="text-end">P.U</th><th className="text-end">Montant</th></tr></thead>
                                                            <tbody>
                                                                {computed.articles.map((ca, i) => (
                                                                    <tr key={i}>
                                                                        <td>{ca.codart} - {ca.designation}</td>
                                                                        <td className="text-end">{ca.qte_globale}</td>
                                                                        <td className="text-end">{ca.prix_unitaire}</td>
                                                                        <td className="text-end">{ca.montant.toLocaleString()}</td>
                                                                    </tr>
                                                                ))}
                                                                <tr className="fw-bold table-secondary">
                                                                    <td colSpan={3} className="text-end">Total Lot</td>
                                                                    <td className="text-end">{computed.total_lot.toLocaleString()}</td>
                                                                </tr>
                                                            </tbody>
                                                        </Table>
                                                    </div>
                                                );
                                            })()
                                        )}

                                        <div className="d-flex gap-2">
                                            <Button size="sm" onClick={() => saveLotArticles(lots[li])}>Sauvegarder articles du lot</Button>
                                        </div>
                                    </Card.Body>
                                </Card>
                            ))}

                            {/* Totaux par bénéficiaire (tous les lots) */}
                            <div className="mt-3">
                                <h6>Totaux par bénéficiaire (tous les lots)</h6>
                                {lots.length === 0 ? (
                                    <div className="text-muted">Aucun lot défini.</div>
                                ) : (
                                    (() => {
                                        const totals = computeBeneficiaryTotals(lots);
                                        const entries = Object.entries(totals);
                                        return entries.length === 0 ? (
                                            <div className="text-muted">Aucune répartition saisie.</div>
                                        ) : (
                                            <Table size="sm" striped bordered>
                                                <thead><tr><th>Bénéficiaire</th><th className="text-end">Qté totale</th><th className="text-end">Montant total</th></tr></thead>
                                                <tbody>
                                                    {entries.map(([id, vals]) => {
                                                        const ben = beneficiaires.find(b => (b.codbeni || b.id_beneficiaire || b.id) == id);
                                                        const label = ben ? (ben.beneficiaire || ben.nom || ben.nom_beneficiaire || ben.nom_beneficiaire) : `ID ${id}`;
                                                        return (
                                                            <tr key={id}>
                                                                <td>{label}</td>
                                                                <td className="text-end">{(vals.qte || 0).toLocaleString()}</td>
                                                                <td className="text-end">{(vals.montant || 0).toLocaleString()}</td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </Table>
                                        );
                                    })()
                                )}
                            </div>

                            <div className="d-flex gap-2 mt-3">
                                <Button onClick={() => setStep(4)}>Suivant : Finaliser</Button>
                                <Button variant="outline-secondary" onClick={() => setStep(2)}>Précédent</Button>
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div>
                            <h5>4) Finalisation</h5>
                            <p>Vous avez créé le marché. Vous pouvez maintenant créer des commandes et réceptions depuis la page détail.</p>
                            <div className="d-flex gap-2">
                                <Button onClick={finish}>Aller au détail du marché</Button>
                                <Button variant="secondary" onClick={() => setStep(3)}>Précédent</Button>
                            </div>
                        </div>
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
};

export default CreateMarcheFullPage;
