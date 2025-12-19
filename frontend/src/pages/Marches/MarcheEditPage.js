import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as marcheService from '../../services/marche.service';
import lotService from '../../services/lot.service';
import * as beneficiaireService from '../../services/beneficiaire.service';
import { Container, Card, Button, Form, Spinner, Alert, Table } from 'react-bootstrap';

const emptyLotArticle = {
    id_m_bc: '',
    codart: '',
    qte_globale: '',
    prix_unitaire: '',
    unite: '',
    repartition: [] // { id_beneficiaire, nom, qte }
};

const MarcheEditPage = () => {
    const { id: marcheId } = useParams();
    const navigate = useNavigate();
    const [marche, setMarche] = useState(null);
    const [lots, setLots] = useState([]);
    const [beneficiaires, setBeneficiaires] = useState([]);
    const [availableArticles, setAvailableArticles] = useState([]); // From article_marche_bcm

    const [selectedLotId, setSelectedLotId] = useState('');
    const [newLotName, setNewLotName] = useState('');
    const [newLotPrefix, setNewLotPrefix] = useState('');
    const [articlesLot, setArticlesLot] = useState([]); // Lines of the selected lot

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Load initial data
    useEffect(() => {
        const load = async () => {
            try {
                setError('');
                const [mRes, lRes, bRes, artRes] = await Promise.all([
                    marcheService.getMarcheById(marcheId),
                    lotService.getLotsByMarche(marcheId),
                    beneficiaireService.getAllBeneficiaires(),
                    marcheService.getMarcheBcmArticles(marcheId)
                ]);
                setMarche(mRes.data);
                setLots(lRes.data);
                setBeneficiaires(bRes.data.beneficiaires || bRes.data);
                setAvailableArticles(artRes.data);
            } catch (err) {
                console.error(err);
                setError('Erreur lors du chargement des données initiales.');
            } finally {
                setLoading(false);
            }
        };
        if (marcheId) load();
    }, [marcheId]);

    // Load articles of selected lot
    useEffect(() => {
        if (!selectedLotId) {
            setArticlesLot([]);
            return;
        }
        const loadLotArticles = async () => {
            try {
                setError('');
                const res = await lotService.getLotArticles(selectedLotId);
                // Map backend response to frontend structure if needed
                // Backend returns: { id_lot_article, id_m_bc, qte_globale, codart, prix_unitaire, unite, designation, repartition }
                setArticlesLot(res.data);
            } catch (err) {
                console.error(err);
                setError('Erreur lors du chargement des articles du lot.');
            }
        };
        loadLotArticles();
    }, [selectedLotId]);

    const handleCreateLot = async e => {
        e.preventDefault();
        if (!newLotName || !newLotPrefix) return;
        try {
            setError('');
            const res = await lotService.createLot({
                id_doc: marcheId,
                nom_lot: newLotName,
                prefixe: newLotPrefix
            });

            if (res.data.existing) {
                // Lot already exists, show message and select it
                setError(res.data.message || 'Un lot avec ce nom existe déjà pour ce marché. Il a été sélectionné.');
                setSelectedLotId(res.data.lot.id_lot);
            } else {
                // New lot created successfully
                setLots(prev => [...prev, res.data]);
                setSelectedLotId(res.data.id_lot);
                setNewLotName('');
                setNewLotPrefix('');
            }
        } catch (err) {
            console.error(err);
            setError('Erreur lors de la création du lot.');
        }
    };

    const handleAddArticleRow = () => {
        setArticlesLot(prev => [...prev, { ...emptyLotArticle }]);
    };

    const updateArticleSelection = (index, id_m_bc) => {
        const article = availableArticles.find(a => a.id_m_bc === parseInt(id_m_bc));
        if (!article) return;

        const copy = [...articlesLot];
        copy[index] = {
            ...copy[index],
            id_m_bc: article.id_m_bc,
            codart: article.codart,
            designation: article.designation,
            prix_unitaire: article.prix,
            unite: article.unite,
            qte_globale: article.quant_demand // Default to requested quantity
        };
        setArticlesLot(copy);
    };

    const updateArticleField = (index, field, value) => {
        const copy = [...articlesLot];
        copy[index] = { ...copy[index], [field]: value };
        setArticlesLot(copy);
    };

    const removeArticleRow = (index) => {
        const copy = [...articlesLot];
        copy.splice(index, 1);
        setArticlesLot(copy);
    };

    const addRepartitionRow = (articleIndex) => {
        const copy = [...articlesLot];
        copy[articleIndex].repartition = [
            ...(copy[articleIndex].repartition || []),
            { id_beneficiaire: '', qte: '' }
        ];
        setArticlesLot(copy);
    };

    const updateRepartitionField = (articleIndex, repIndex, field, value) => {
        const copy = [...articlesLot];
        const reps = [...(copy[articleIndex].repartition || [])];
        reps[repIndex] = { ...reps[repIndex], [field]: value };
        copy[articleIndex].repartition = reps;
        setArticlesLot(copy);
    };

    const removeRepartitionRow = (articleIndex, repIndex) => {
        const copy = [...articlesLot];
        const reps = [...(copy[articleIndex].repartition || [])];
        reps.splice(repIndex, 1);
        copy[articleIndex].repartition = reps;
        setArticlesLot(copy);
    };

    const handleSaveLotArticles = async () => {
        if (!selectedLotId) return;
        try {
            setError('');
            await lotService.saveLotArticles(selectedLotId, articlesLot);
            alert('Lot enregistré avec succès');
        } catch (err) {
            console.error(err);
            setError("Erreur lors de l'enregistrement du lot.");
        }
    };

    if (loading) return (
        <Container className="text-center mt-5">
            <Spinner animation="border" />
            <p>Chargement des informations du marché...</p>
        </Container>
    );
    if (error) return <Container className="mt-4"><Alert variant="danger">{error}</Alert></Container>;

    return (
        <Container fluid className="mt-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                    <h2 className="mb-0">Détail du marché : Marché {marche.reference} – Édition des lots</h2>
                    <p className="text-muted mb-0">Objet : {marche.objet}</p>
                </div>
                <Button variant="outline-secondary" onClick={() => navigate(`/marches/${marcheId}`)}><i className="bi bi-arrow-left me-2"></i>Retour au détail</Button>
            </div>

            {/* Sélection / création lot */}
            <div className="card mb-4 shadow-sm">
                <div className="card-header">
                    <h5 className="mb-0"><i className="bi bi-grid-3x3-gap-fill me-2"></i>Gestion des Lots</h5>
                </div>
                <div className="card-body">
                    <div className="mb-3">
                        <label className="form-label fw-bold">Sélectionner un lot existant :</label>
                        <select
                            className="form-select"
                            value={selectedLotId}
                            onChange={e => setSelectedLotId(e.target.value)}
                        >
                            <option value="">-- Choisir un lot --</option>
                            {lots.map(l => (
                                <option key={l.id_lot} value={l.id_lot}>
                                    {l.nom_lot} ({l.ref_lot})
                                </option>
                            ))}
                        </select>
                    </div>

                    <hr />

                    <h6 className="mb-3">Ou créer un nouveau lot :</h6>
                    <form className="row g-3 align-items-end" onSubmit={handleCreateLot}>
                        <div className="col-md-4">
                            <label className="form-label">Nom du lot</label>
                            <input
                                className="form-control"
                                placeholder="Ex: Bizerte"
                                value={newLotName}
                                onChange={e => setNewLotName(e.target.value)}
                            />
                        </div>
                        <div className="col-md-2">
                            <label className="form-label">Préfixe</label>
                            <input
                                className="form-control"
                                placeholder="Ex: B"
                                value={newLotPrefix}
                                onChange={e => setNewLotPrefix(e.target.value.toUpperCase())}
                                maxLength={2}
                            />
                        </div>
                        <div className="col-md-3">
                            <button className="btn btn-outline-primary w-100" type="submit" disabled={!newLotName || !newLotPrefix}>
                                <i className="bi bi-plus-circle me-2"></i>Créer le lot
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Articles + composition bénéficiaires pour le lot sélectionné */}
            {selectedLotId && (
                <div className="card shadow-sm">
                    <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
                        <h5 className="mb-0">Composition du lot : {lots.find(l => l.id_lot === parseInt(selectedLotId))?.nom_lot}</h5>
                        <button className="btn btn-sm btn-light" onClick={handleAddArticleRow}>
                            <i className="bi bi-plus-lg me-2"></i>Ajouter un article
                        </button>
                    </div>
                    <div className="card-body">
                        {articlesLot.length === 0 && <p className="text-muted text-center my-3">Aucun article dans ce lot. Ajoutez-en un !</p>}

                        {articlesLot.map((art, idx) => (
                            <div key={idx} className="mb-4 border rounded p-3 bg-light position-relative">
                                <button
                                    className="btn btn-sm btn-danger position-absolute top-0 end-0 m-2"
                                    onClick={() => removeArticleRow(idx)}
                                    title="Supprimer cet article du lot"
                                >
                                    <i className="bi bi-trash"></i>
                                </button>

                                <div className="row g-3 mb-3">
                                    <div className="col-md-5">
                                        <label className="form-label small text-muted">Article (depuis BCM)</label>
                                        <select
                                            className="form-select"
                                            value={art.id_m_bc || ''}
                                            onChange={e => updateArticleSelection(idx, e.target.value)}
                                        >
                                            <option value="">-- Sélectionner un article --</option>
                                            {availableArticles.map(a => (
                                                <option key={a.id_m_bc} value={a.id_m_bc}>
                                                    {a.codart} - {a.designation} ({a.prix} TND)
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-md-3">
                                        <label className="form-label small text-muted">Qté globale Lot</label>
                                        <input
                                            className="form-control"
                                            type="number"
                                            placeholder="Qté globale"
                                            value={art.qte_globale}
                                            onChange={e => updateArticleField(idx, 'qte_globale', e.target.value)}
                                        />
                                    </div>
                                    <div className="col-md-2">
                                        <label className="form-label small text-muted">Prix Unitaire</label>
                                        <input
                                            className="form-control"
                                            type="text"
                                            value={art.prix_unitaire || ''}
                                            readOnly
                                            disabled
                                        />
                                    </div>
                                    <div className="col-md-2">
                                        <label className="form-label small text-muted">Unité</label>
                                        <input className="form-control" value={art.unite || ''} readOnly disabled />
                                    </div>
                                </div>

                                {/* Répartition bénéficiaires */}
                                <div className="card border-0 bg-white p-2">
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <h6 className="mb-0 text-primary small">Répartition par bénéficiaire</h6>
                                        <button
                                            type="button"
                                            className="btn btn-xs btn-outline-secondary py-0"
                                            onClick={() => addRepartitionRow(idx)}
                                        >
                                            <i className="bi bi-plus"></i> Bénéficiaire
                                        </button>
                                    </div>
                                    {(art.repartition || []).map((r, rIdx) => (
                                        <div className="row g-2 align-items-center mb-1" key={rIdx}>
                                            <div className="col-md-6">
                                                <select
                                                    className="form-select form-select-sm"
                                                    value={r.id_beneficiaire}
                                                    onChange={e =>
                                                        updateRepartitionField(idx, rIdx, 'id_beneficiaire', e.target.value)
                                                    }
                                                >
                                                    <option value="">-- Bénéficiaire --</option>
                                                    {beneficiaires.map(b => (
                                                        <option key={b.codbeni} value={b.codbeni}>
                                                            {b.beneficiaire}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="col-md-4">
                                                <input
                                                    className="form-control form-select-sm"
                                                    type="number"
                                                    placeholder="Qté affectée"
                                                    value={r.qte}
                                                    onChange={e =>
                                                        updateRepartitionField(idx, rIdx, 'qte', e.target.value)
                                                    }
                                                />
                                            </div>
                                            <div className="col-md-2">
                                                <button
                                                    className="btn btn-sm text-danger"
                                                    onClick={() => removeRepartitionRow(idx, rIdx)}
                                                >
                                                    <i className="bi bi-x-circle"></i>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    {(!art.repartition || art.repartition.length === 0) && (
                                        <em className="small text-muted">Aucune répartition définie.</em>
                                    )}
                                </div>
                            </div>
                        ))}

                        <div className="d-grid gap-2 d-md-flex justify-content-md-end mt-4">
                            <Button variant="success" size="lg" onClick={handleSaveLotArticles}>
                                <i className="bi bi-save me-2"></i>Enregistrer le Lot
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </Container>
    );
};

export default MarcheEditPage;
