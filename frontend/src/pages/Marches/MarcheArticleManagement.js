import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Modal, Form, Table, Alert, Badge, Spinner, Tabs, Tab } from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import {
    getMarcheById,
    getMarcheArticles,
    getMarcheFullDetail,
    getFamilles,
    getFournisseurs,
    getAvailableArticlesForMarche,
    addArticleToMarche
} from '../../services/marche.service';
import CustomSelect from '../../components/CustomSelect';

const MarcheArticleManagement = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // State management
    const [marche, setMarche] = useState(null);
    const [articles, setArticles] = useState([]);
    const [availableArticles, setAvailableArticles] = useState([]);
    const [lots, setLots] = useState([]);
    const [familles, setFamilles] = useState([]);
    const [fournisseurs, setFournisseurs] = useState([]);

    // Loading states
    const [loading, setLoading] = useState(true);
    const [articlesLoading, setArticlesLoading] = useState(false);
    const [lotsLoading, setLotsLoading] = useState(false);

    // Modal states
    const [showAddArticleModal, setShowAddArticleModal] = useState(false);
    const [showCreateLotModal, setShowCreateLotModal] = useState(false);
    const [showAddToLotModal, setShowAddToLotModal] = useState(false);
    const [showAllocateModal, setShowAllocateModal] = useState(false);

    // Form states
    const [selectedArticle, setSelectedArticle] = useState('');
    const [prixUnitaire, setPrixUnitaire] = useState('');
    const [selectedLot, setSelectedLot] = useState('');
    const [lotName, setLotName] = useState('');
    const [lotRef, setLotRef] = useState('');
    const [qteGlobale, setQteGlobale] = useState('');

    // Beneficiary allocation states
    const [selectedLotArticle, setSelectedLotArticle] = useState(null);
    const [allocations, setAllocations] = useState([]);
    const [availableBeneficiaries, setAvailableBeneficiaries] = useState([]);
    const [loadingAllocations, setLoadingAllocations] = useState(false);

    // Error/Success states
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        loadInitialData();
    }, [id]);

    const loadInitialData = async () => {
        try {
            setLoading(true);
            const [marcheRes, articlesRes, lotsRes, famillesRes, fournisseursRes] = await Promise.all([
                getMarcheById(id),
                getMarcheArticles(id),
                getMarcheFullDetail(id),
                getFamilles(),
                getFournisseurs()
            ]);

            setMarche(marcheRes.data || marcheRes);
            setArticles(articlesRes.data || articlesRes || []);
            setLots(lotsRes.data?.lots || lotsRes.data || []);
            setFamilles(famillesRes.data || famillesRes);
            setFournisseurs(fournisseursRes.data || fournisseursRes);

            // Debug logging
            console.log('Loaded articles:', articlesRes.data || articlesRes);
            console.log('Loaded lots:', lotsRes.data?.lots || lotsRes.data);
        } catch (err) {
            setError('Erreur lors du chargement des données');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const loadAvailableArticles = async () => {
        try {
            setArticlesLoading(true);
            const response = await getAvailableArticlesForMarche(id);
            setAvailableArticles(response.data || []);
        } catch (err) {
            setError('Erreur lors du chargement des articles disponibles');
            console.error(err);
        } finally {
            setArticlesLoading(false);
        }
    };

    const handleAddArticle = async () => {
        if (!selectedArticle || !prixUnitaire) {
            setError('Veuillez sélectionner un article et saisir un prix unitaire');
            return;
        }

        try {
            await addArticleToMarche(id, {
                codart: selectedArticle,
                prix_unitaire: parseFloat(prixUnitaire)
            });

            setSuccess('Article ajouté avec succès');
            setShowAddArticleModal(false);
            setSelectedArticle('');
            setPrixUnitaire('');
            loadInitialData();
        } catch (err) {
            setError(err.response?.data?.error || 'Erreur lors de l\'ajout de l\'article');
        }
    };

    const handleCreateLot = async () => {
        if (!lotName.trim()) {
            setError('Veuillez saisir un nom pour le lot');
            return;
        }

        try {
            // Call the lot creation API
            const response = await fetch('http://localhost:5000/api/lots', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id_doc: id, // marche id
                    nom_lot: lotName.trim(),
                    prefixe: lotRef.trim() || 'LOT'
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Erreur lors de la création du lot');
            }

            setSuccess('Lot créé avec succès');
            setShowCreateLotModal(false);
            setLotName('');
            setLotRef('');
            loadInitialData();
        } catch (err) {
            setError(err.message || 'Erreur lors de la création du lot');
            console.error(err);
        }
    };

    const handleAddToLot = async () => {
        if (!selectedLot || !selectedArticle || !qteGlobale) {
            setError('Veuillez remplir tous les champs');
            return;
        }

        if (articles.length === 0) {
            setError('Aucun article disponible dans ce marché. Veuillez d\'abord ajouter des articles au marché.');
            return;
        }

        // Validate that the selected lot exists
        const selectedLotData = lots.find(lot => lot.id_lot === parseInt(selectedLot));
        if (!selectedLotData) {
            setError('Lot sélectionné non trouvé. Veuillez rafraîchir la page.');
            return;
        }

        try {
            // Find the selected article's id_m_bc from the articles array
            const selectedArticleData = articles.find(art => art.id_m_bc === parseInt(selectedArticle));
            if (!selectedArticleData) {
                setError('Article sélectionné non trouvé');
                return;
            }

            console.log('Adding article to lot:', {
                id_lot: parseInt(selectedLot),
                id_m_bc: selectedArticleData.id_m_bc,
                qte_globale: parseFloat(qteGlobale)
            });

            // Call the add article to lot API
            const response = await fetch(`http://localhost:5000/api/marches/${id}/lots/articles`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id_lot: parseInt(selectedLot),
                    id_m_bc: selectedArticleData.id_m_bc,
                    qte_globale: parseFloat(qteGlobale)
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Erreur HTTP ${response.status}`);
            }

            setSuccess('Article ajouté au lot avec succès');
            setShowAddToLotModal(false);
            setSelectedLot('');
            setSelectedArticle('');
            setQteGlobale('');
            loadInitialData();
        } catch (err) {
            console.error('Error adding article to lot:', err);
            setError(err.message || 'Erreur lors de l\'ajout au lot');
        }
    };

    const handleOpenAllocationModal = async (lotArticle) => {
        console.log('Opening allocation modal for article:', lotArticle);
        setSelectedLotArticle(lotArticle);
        setShowAllocateModal(true);
        setLoadingAllocations(true);
        setError('');

        try {
            // Load available beneficiaries
            console.log('Fetching beneficiaries...');
            const response = await fetch('http://localhost:5000/api/lots/available-beneficiaries');
            if (!response.ok) {
                throw new Error(`Erreur HTTP ${response.status}: ${response.statusText}`);
            }
            const beneficiaries = await response.json();
            console.log('Beneficiaries loaded:', beneficiaries);
            setAvailableBeneficiaries(beneficiaries);

            // Load current allocations for this article
            const currentAllocations = lotArticle.repartition || [];
            console.log('Current allocations:', currentAllocations);
            const allocationsMap = currentAllocations.reduce((acc, alloc) => {
                acc[alloc.id_beneficiaire] = alloc.qte;
                return acc;
            }, {});

            // Initialize allocations state with all beneficiaries
            const initialAllocations = beneficiaries.map(benef => ({
                id_beneficiaire: benef.codbeni,
                nom: benef.beneficiaire,
                qte: allocationsMap[benef.codbeni] || 0
            }));

            console.log('Initial allocations:', initialAllocations);
            setAllocations(initialAllocations);
        } catch (err) {
            console.error('Erreur lors du chargement des données d\'allocation:', err);
            setError(`Erreur lors du chargement des bénéficiaires: ${err.message}`);
        } finally {
            setLoadingAllocations(false);
        }
    };

    const handleAllocationChange = (beneficiaireId, quantity) => {
        setAllocations(prev => prev.map(alloc =>
            alloc.id_beneficiaire === beneficiaireId
                ? { ...alloc, qte: parseFloat(quantity) || 0 }
                : alloc
        ));
    };

    const handleSaveAllocations = async () => {
        if (!selectedLotArticle) {
            setError('Article non sélectionné');
            return;
        }

        try {
            setError('');

            // Filter out zero allocations and prepare data
            const validAllocations = allocations
                .filter(alloc => parseFloat(alloc.qte) > 0)
                .map(alloc => ({
                    id_beneficiaire: alloc.id_beneficiaire,
                    qte_affectee: parseFloat(alloc.qte)
                }));

            console.log('Valid allocations to save:', validAllocations);

            // Validate total allocation doesn't exceed global quantity
            const totalAllocated = validAllocations.reduce((sum, alloc) => sum + alloc.qte_affectee, 0);
            const qteGlobale = parseFloat(selectedLotArticle.qte_globale) || 0;

            console.log(`Total allocated: ${totalAllocated}, Global quantity: ${qteGlobale}`);

            if (totalAllocated > qteGlobale) {
                setError(`La quantité totale allouée (${totalAllocated.toFixed(2)}) dépasse la quantité globale (${qteGlobale.toFixed(2)})`);
                return;
            }

            // Call the allocation API
            const response = await fetch(`http://localhost:5000/api/marches/${id}/lots/articles/allocate`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id_lot_article: selectedLotArticle.id_lot_article,
                    allocations: validAllocations
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || `Erreur HTTP ${response.status}`);
            }

            setSuccess('Allocations sauvegardées avec succès');
            setShowAllocateModal(false);
            setSelectedLotArticle(null);
            setAllocations([]);
            loadInitialData();
        } catch (err) {
            console.error('Erreur lors de la sauvegarde des allocations:', err);
            setError(err.message || 'Erreur lors de la sauvegarde des allocations');
        }
    };

    if (loading) {
        return (
            <Container className="text-center py-5">
                <Spinner animation="border" size="lg" style={{ color: '#007bff' }} />
                <p className="mt-3">Chargement de la gestion des articles...</p>
            </Container>
        );
    }

    return (
        <Container fluid className="py-4">
            <Row className="mb-4">
                <Col>
                    <div className="d-flex justify-content-between align-items-center">
                        <div>
                            <h2 style={{ color: '#007bff', fontWeight: 'bold' }}>
                                📦 Gestion des Articles - {marche?.reference}
                            </h2>
                            <p className="text-muted mb-0">{marche?.objet}</p>
                            <small className="text-muted">
                                Fournisseur: {marche?.fournisseur_nom} | Famille: {marche?.famille_nom}
                            </small>
                        </div>
                        <Button variant="outline-secondary" onClick={() => navigate('/marches')}>
                            ← Retour aux marchés
                        </Button>
                    </div>
                </Col>
            </Row>

            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
            {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

            <Tabs defaultActiveKey="articles" className="mb-4">
                <Tab eventKey="articles" title="📋 Articles du Marché">
                    <Alert variant="info" className="mb-3">
                        <strong>💡 Workflow :</strong>
                        <ol className="mb-0 mt-2">
                            <li><strong>Étape 1 :</strong> Ajoutez d'abord les articles au marché (une seule fois par article)</li>
                            <li><strong>Étape 2 :</strong> Créez des lots et répartissez les articles entre eux</li>
                            <li><strong>Étape 3 :</strong> Allouez les quantités aux bénéficiaires dans chaque lot</li>
                        </ol>
                    </Alert>
                    <Row>
                        <Col lg={8}>
                            <Card>
                                <Card.Header>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <h5 className="mb-0">Articles ({articles.length})</h5>
                                        <div className="d-flex gap-2">
                                            <small className="text-muted align-self-center">
                                                Étape 1: Ajouter au marché
                                            </small>
                                            <Button
                                                variant="primary"
                                                size="sm"
                                                onClick={() => {
                                                    setShowAddArticleModal(true);
                                                    loadAvailableArticles();
                                                }}
                                            >
                                                ➕ Ajouter Article
                                            </Button>
                                        </div>
                                    </div>
                                </Card.Header>
                                <Card.Body>
                                    {articles.length === 0 ? (
                                        <div className="text-center py-4">
                                            <p className="text-muted">Aucun article dans ce marché</p>
                                            <Button
                                                variant="outline-primary"
                                                onClick={() => {
                                                    setShowAddArticleModal(true);
                                                    loadAvailableArticles();
                                                }}
                                            >
                                                Ajouter le premier article
                                            </Button>
                                        </div>
                                    ) : (
                                        <Table responsive hover>
                                            <thead>
                                                <tr>
                                                    <th>Code</th>
                                                    <th>Désignation</th>
                                                    <th>Prix Unitaire</th>
                                                    <th>Unité</th>
                                                    <th>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {articles.map((article) => {
                                                    console.log('Rendering article:', article);
                                                    const prix = parseFloat(article.prix) || 0;
                                                    return (
                                                        <tr key={article.id_m_bc}>
                                                            <td><code>{article.codart}</code></td>
                                                            <td>{article.article_designation}</td>
                                                            <td><strong>{prix.toFixed(2)} TND</strong></td>
                                                            <td>{article.nom_unite || '-'}</td>
                                                            <td>
                                                                <Button variant="outline-danger" size="sm">
                                                                    🗑️ Retirer
                                                                </Button>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </Table>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col lg={4}>
                            <Card>
                                <Card.Header>
                                    <h5 className="mb-0">📊 Statistiques</h5>
                                </Card.Header>
                                <Card.Body>
                                    <div className="mb-3">
                                        <strong>Total Articles:</strong> {articles.length}
                                    </div>
                                    <div className="mb-3">
                                        <strong>Montant Total:</strong>{' '}
                                        {articles.reduce((sum, art) => {
                                            const prix = parseFloat(art.prix) || 0;
                                            return sum + (isNaN(prix) ? 0 : prix);
                                        }, 0).toFixed(2)} TND
                                    </div>
                                    <div className="mb-3">
                                        <strong>Famille:</strong> {marche?.famille_nom}
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Tab>

                <Tab eventKey="lots" title="📦 Gestion des Lots">
                    <Row>
                        <Col lg={8}>
                            <Card>
                                <Card.Header>
                                    <div className="d-flex justify-content-between align-items-center">
                                        <h5 className="mb-0">Lots ({lots.length})</h5>
                                        <div className="d-flex gap-2">
                                            <small className="text-muted align-self-center">
                                                Étape 2: Créer lots et répartir
                                            </small>
                                            <Button
                                                variant="success"
                                                size="sm"
                                                onClick={() => setShowCreateLotModal(true)}
                                            >
                                                ➕ Créer Lot
                                            </Button>
                                        </div>
                                    </div>
                                </Card.Header>
                                <Card.Body>
                                    {lots.length === 0 ? (
                                        <div className="text-center py-4">
                                            <p className="text-muted">Aucun lot dans ce marché</p>
                                            <Button
                                                variant="outline-success"
                                                onClick={() => setShowCreateLotModal(true)}
                                            >
                                                Créer le premier lot
                                            </Button>
                                        </div>
                                    ) : (
                                        <div>
                                            {lots.map((lot) => (
                                                <Card key={lot.id_lot} className="mb-3">
                                                    <Card.Header className="d-flex justify-content-between align-items-center">
                                                        <div>
                                                            <h6 className="mb-0">{lot.nom_lot}</h6>
                                                            <small className="text-muted">Réf: {lot.ref_lot}</small>
                                                        </div>
                                                        <div>
                                                            <Badge bg="info" className="me-2">
                                                                {lot.articles?.length || 0} articles
                                                            </Badge>
                                                            {articles.length > 0 ? (
                                                                <Button
                                                                    variant="outline-primary"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        setSelectedLot(lot.id_lot.toString()); // Convert to string for select
                                                                        setShowAddToLotModal(true);
                                                                    }}
                                                                >
                                                                    ➕ Ajouter Article
                                                                </Button>
                                                            ) : (
                                                                <small className="text-muted">
                                                                    Ajoutez d'abord des articles au marché
                                                                </small>
                                                            )}
                                                        </div>
                                                    </Card.Header>
                                                    <Card.Body>
                                                        {lot.articles && lot.articles.length > 0 ? (
                                                            <Table size="sm" responsive>
                                                                <thead>
                                                                    <tr>
                                                                        <th>Article</th>
                                                                        <th>Qté Globale</th>
                                                                        <th>Prix</th>
                                                                        <th>Montant</th>
                                                                        <th>Actions</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {lot.articles.map((article) => {
                                                                        const qteGlobale = parseFloat(article.qte_globale) || 0;
                                                                        const prixUnitaire = parseFloat(article.prix_unitaire) || 0;
                                                                        const montant = qteGlobale * prixUnitaire;

                                                                        return (
                                                                            <tr key={article.id_lot_article}>
                                                                                <td>{article.designation}</td>
                                                                                <td>{qteGlobale.toFixed(2)}</td>
                                                                                <td>{prixUnitaire.toFixed(2)} TND</td>
                                                                                <td>{montant.toFixed(2)} TND</td>
                                                                                <td>
                                                                                    <Button
                                                                                        variant="outline-info"
                                                                                        size="sm"
                                                                                        onClick={() => handleOpenAllocationModal(article)}
                                                                                    >
                                                                                        👥 Répartir
                                                                                    </Button>
                                                                                </td>
                                                                            </tr>
                                                                        );
                                                                    })}
                                                                </tbody>
                                                            </Table>
                                                        ) : (
                                                            <p className="text-muted small">Aucun article dans ce lot</p>
                                                        )}
                                                        <div className="mt-2">
                                                            <strong>Total Lot: {lot.total_lot?.toFixed(2) || '0.00'} TND</strong>
                                                        </div>
                                                    </Card.Body>
                                                </Card>
                                            ))}
                                        </div>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col lg={4}>
                            <Card>
                                <Card.Header>
                                    <h5 className="mb-0">📊 Synthèse Lots</h5>
                                </Card.Header>
                                <Card.Body>
                                    <div className="mb-3">
                                        <strong>Nombre de Lots:</strong> {lots.length}
                                    </div>
                                    <div className="mb-3">
                                        <strong>Montant Total Marché:</strong>{' '}
                                        {lots.reduce((sum, lot) => sum + (lot.total_lot || 0), 0).toFixed(2)} TND
                                    </div>
                                    <div className="mb-3">
                                        <strong>Articles Total:</strong>{' '}
                                        {lots.reduce((sum, lot) => sum + (lot.articles?.length || 0), 0)}
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                </Tab>
            </Tabs>

            {/* Add Article Modal */}
            <Modal show={showAddArticleModal} onHide={() => setShowAddArticleModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>➕ Ajouter un Article au Marché</Modal.Title>
                    <small className="text-muted">⚠️ Un article ne peut être ajouté qu'une seule fois au marché</small>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <CustomSelect
                            label="Article Disponible"
                            name="article"
                            value={selectedArticle}
                            onChange={(e) => setSelectedArticle(e.target.value)}
                            options={availableArticles}
                            loading={articlesLoading}
                            placeholder="Sélectionner un article"
                            required={true}
                        />

                        <Form.Group className="mb-3">
                            <Form.Label style={{ color: '#007bff', fontWeight: '600' }}>
                                Prix Unitaire (TND) *
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                value={prixUnitaire}
                                onChange={(e) => setPrixUnitaire(e.target.value)}
                                placeholder="0.00"
                                required
                            />
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowAddArticleModal(false)}>
                        Annuler
                    </Button>
                    <Button variant="primary" onClick={handleAddArticle}>
                        ➕ Ajouter Article
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Create Lot Modal */}
            <Modal show={showCreateLotModal} onHide={() => setShowCreateLotModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>📦 Créer un Nouveau Lot</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label style={{ color: '#007bff', fontWeight: '600' }}>
                                Nom du Lot *
                            </Form.Label>
                            <Form.Control
                                type="text"
                                value={lotName}
                                onChange={(e) => setLotName(e.target.value)}
                                placeholder="Ex: Lot 1 - Matériel Informatique"
                                required
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Référence du Lot</Form.Label>
                            <Form.Control
                                type="text"
                                value={lotRef}
                                onChange={(e) => setLotRef(e.target.value)}
                                placeholder="Ex: LOT-001"
                            />
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCreateLotModal(false)}>
                        Annuler
                    </Button>
                    <Button variant="success" onClick={handleCreateLot}>
                        📦 Créer Lot
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Add to Lot Modal */}
            <Modal show={showAddToLotModal} onHide={() => setShowAddToLotModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>📦 Ajouter Article au Lot</Modal.Title>
                    <small className="text-muted">✅ Le même article peut être ajouté à plusieurs lots avec des quantités différentes</small>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <CustomSelect
                            label="Lot"
                            name="lot"
                            value={selectedLot}
                            onChange={(e) => setSelectedLot(e.target.value)}
                            options={lots.map(lot => ({
                                value: lot.id_lot,
                                label: `${lot.nom_lot} (${lot.ref_lot})`
                            }))}
                            placeholder="Sélectionner un lot"
                            required={true}
                        />

                        <CustomSelect
                            label="Article du Marché"
                            name="article"
                            value={selectedArticle}
                            onChange={(e) => setSelectedArticle(e.target.value)}
                            options={articles.map(article => ({
                                value: article.id_m_bc,
                                label: `${article.codart} - ${article.article_designation}`
                            }))}
                            placeholder={articles.length === 0 ? "Aucun article disponible - ajoutez d'abord des articles au marché" : "Sélectionner un article"}
                            required={true}
                            disabled={articles.length === 0}
                        />

                        <Form.Group className="mb-3">
                            <Form.Label style={{ color: '#007bff', fontWeight: '600' }}>
                                Quantité Globale *
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                value={qteGlobale}
                                onChange={(e) => setQteGlobale(e.target.value)}
                                placeholder="0.00"
                                required
                            />
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowAddToLotModal(false)}>
                        Annuler
                    </Button>
                    <Button variant="primary" onClick={handleAddToLot}>
                        📦 Ajouter au Lot
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Beneficiary Allocation Modal */}
            <Modal show={showAllocateModal} onHide={() => setShowAllocateModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>👥 Répartition aux Bénéficiaires</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedLotArticle && (
                        <div className="mb-3">
                            <h6>Article: {selectedLotArticle.designation}</h6>
                            <p className="text-muted">Quantité globale: {selectedLotArticle.qte_globale}</p>
                        </div>
                    )}
                    {loadingAllocations ? (
                        <div className="text-center py-4">
                            <Spinner animation="border" size="sm" />
                            <p className="mt-2">Chargement des bénéficiaires...</p>
                        </div>
                    ) : allocations.length === 0 ? (
                        <div className="text-center py-4">
                            <p className="text-muted">Aucun bénéficiaire disponible</p>
                        </div>
                    ) : (
                        <Table size="sm" responsive>
                            <thead>
                                <tr>
                                    <th>Bénéficiaire</th>
                                    <th>Quantité à allouer</th>
                                    <th>Montant</th>
                                </tr>
                            </thead>
                            <tbody>
                                {allocations.map((alloc) => (
                                    <tr key={alloc.id_beneficiaire}>
                                        <td>{alloc.nom}</td>
                                        <td>
                                            <Form.Control
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={alloc.qte}
                                                onChange={(e) => handleAllocationChange(alloc.id_beneficiaire, e.target.value)}
                                                size="sm"
                                            />
                                        </td>
                                        <td>
                                            {selectedLotArticle ?
                                                ((parseFloat(alloc.qte) || 0) * (parseFloat(selectedLotArticle.prix_unitaire) || 0)).toFixed(2) : '0.00'} TND
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td><strong>Total alloué:</strong></td>
                                    <td><strong>{allocations.reduce((sum, alloc) => sum + (parseFloat(alloc.qte) || 0), 0).toFixed(2)}</strong></td>
                                    <td><strong>
                                        {selectedLotArticle ?
                                            (allocations.reduce((sum, alloc) => sum + ((parseFloat(alloc.qte) || 0) * (parseFloat(selectedLotArticle.prix_unitaire) || 0)), 0)).toFixed(2) : '0.00'} TND
                                    </strong></td>
                                </tr>
                            </tfoot>
                        </Table>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowAllocateModal(false)}>
                        Annuler
                    </Button>
                    <Button
                        variant="success"
                        onClick={handleSaveAllocations}
                        disabled={loadingAllocations || allocations.length === 0}
                    >
                        💾 Sauvegarder Allocations
                    </Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default MarcheArticleManagement;