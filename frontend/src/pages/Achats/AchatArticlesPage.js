import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Card, Button, Alert, Table, Modal, Form, Row, Col, Badge } from 'react-bootstrap';
import { getMarcheById, getMarcheBcmArticles, addArticleToMarche } from '../../services/marche.service';
import { getLotsByMarche, createLot, getLotArticles, saveLotArticles } from '../../services/lot.service';
import { getAllBeneficiaires } from '../../services/beneficiaire.service';
import { getAllArticles } from '../../services/article.service';

const AchatArticlesPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [marche, setMarche] = useState(null);
    const [lots, setLots] = useState([]);
    const [selectedLot, setSelectedLot] = useState(null);
    const [lotArticles, setLotArticles] = useState([]);
    const [beneficiaires, setBeneficiaires] = useState([]);
    const [availableArticles, setAvailableArticles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Modals
    const [showAddArticleModal, setShowAddArticleModal] = useState(false);
    const [showCreateLotModal, setShowCreateLotModal] = useState(false);
    const [showAllocateModal, setShowAllocateModal] = useState(false);
    const [selectedArticle, setSelectedArticle] = useState(null);

    // Form states
    const [newLot, setNewLot] = useState({ nom_lot: '', prefixe: '' });
    const [newArticle, setNewArticle] = useState({ codart: '', prix: '', unite: '' });
    const [allocations, setAllocations] = useState([]);

    useEffect(() => {
        loadData();
        loadAvailableArticles();
    }, [id]);

    const loadData = async () => {
        try {
            setLoading(true);
            const [marcheRes, lotsRes, benefRes] = await Promise.all([
                getMarcheById(id),
                getLotsByMarche(id),
                getAllBeneficiaires()
            ]);
            setMarche(marcheRes.data);
            setLots(lotsRes.data || []);
            setBeneficiaires(benefRes.data || []);
        } catch (err) {
            setError('Erreur lors du chargement des données');
        } finally {
            setLoading(false);
        }
    };

    const loadLotArticles = async (lotId) => {
        try {
            const response = await getLotArticles(lotId);
            setLotArticles(response.data || []);
        } catch (err) {
            setError('Erreur lors du chargement des articles du lot');
        }
    };

    const handleSelectLot = (lot) => {
        setSelectedLot(lot);
        loadLotArticles(lot.id_lot);
    };

    const handleCreateLot = async () => {
        try {
            const data = { ...newLot, id_doc: parseInt(id) };
            const res = await createLot(data);

            if (res.data.existing) {
                // Lot already exists, show message
                setError(res.data.message || 'Un lot avec ce nom existe déjà pour ce marché.');
            } else {
                // New lot created successfully
                setSuccess('Lot créé avec succès');
                setShowCreateLotModal(false);
                setNewLot({ nom_lot: '', prefixe: '' });
                loadData();
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Erreur lors de la création du lot');
        }
    };

    const loadAvailableArticles = async () => {
        try {
            const response = await getMarcheBcmArticles(id);
            setAvailableArticles(response.data || []);
        } catch (err) {
            // Si pas d'articles, charger depuis le catalogue
            try {
                const artResponse = await getAllArticles();
                setAvailableArticles(artResponse.data || []);
            } catch (err2) {
                console.error('Erreur chargement articles', err2);
            }
        }
    };

    const handleAddArticleToMarche = async () => {
        try {
            await addArticleToMarche(id, {
                codart: newArticle.codart,
                qte_demandee: 0, // Sera défini dans le lot
                prix_unitaire: parseFloat(newArticle.prix)
            });
            setSuccess('Article ajouté à l\'achat');
            setShowAddArticleModal(false);
            setNewArticle({ codart: '', prix: '', unite: '' });
            loadAvailableArticles();
        } catch (err) {
            setError(err.response?.data?.error || 'Erreur lors de l\'ajout de l\'article');
        }
    };

    const handleOpenAllocateModal = async (article) => {
        setSelectedArticle(article);
        // Charger les allocations existantes
        const existingAllocs = article.repartition || [];
        setAllocations(existingAllocs.length > 0 ? existingAllocs : [{ id_beneficiaire: '', qte: '' }]);
        setShowAllocateModal(true);
    };

    const handleSaveAllocations = async () => {
        try {
            const articlesToSave = lotArticles.map(art => {
                if (art.id_lot_article === selectedArticle.id_lot_article) {
                    return {
                        ...art,
                        repartition: allocations.filter(a => a.id_beneficiaire && a.qte)
                    };
                }
                return art;
            });

            await saveLotArticles(selectedLot.id_lot, articlesToSave);
            setSuccess('Répartition sauvegardée');
            setShowAllocateModal(false);
            loadLotArticles(selectedLot.id_lot);
        } catch (err) {
            setError(err.response?.data?.error || 'Erreur lors de la sauvegarde');
        }
    };

    const handleAddAllocationRow = () => {
        setAllocations([...allocations, { id_beneficiaire: '', qte: '' }]);
    };

    const handleAllocationChange = (index, field, value) => {
        const newAllocs = [...allocations];
        newAllocs[index] = { ...newAllocs[index], [field]: value };
        setAllocations(newAllocs);
    };

    if (loading) return <Container className="mt-4"><Alert>Chargement...</Alert></Container>;

    return (
        <Container className="mt-4">
            <Card>
                <Card.Header className="d-flex justify-content-between align-items-center">
                    <div>
                        <h4>Gestion des Articles par Lot - {marche?.reference}</h4>
                        <small className="text-muted">{marche?.type_achat} - {marche?.objet}</small>
                    </div>
                    <Button variant="secondary" onClick={() => navigate(`/marches/${id}`)}>
                        Retour
                    </Button>
                </Card.Header>
                <Card.Body>
                    {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
                    {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

                    <Row>
                        <Col md={4}>
                            <Card>
                                <Card.Header className="d-flex justify-content-between">
                                    <span>Lots</span>
                                    <Button size="sm" variant="primary" onClick={() => setShowCreateLotModal(true)}>
                                        + Nouveau Lot
                                    </Button>
                                </Card.Header>
                                <Card.Body>
                                    {lots.length === 0 ? (
                                        <p className="text-muted">Aucun lot créé</p>
                                    ) : (
                                        <div className="list-group">
                                            {lots.map(lot => (
                                                <button
                                                    key={lot.id_lot}
                                                    className={`list-group-item list-group-item-action ${selectedLot?.id_lot === lot.id_lot ? 'active' : ''}`}
                                                    onClick={() => handleSelectLot(lot)}
                                                >
                                                    <strong>{lot.nom_lot}</strong>
                                                    <br />
                                                    <small>{lot.ref_lot}</small>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </Card.Body>
                            </Card>
                        </Col>

                        <Col md={8}>
                            {selectedLot ? (
                                <Card>
                                    <Card.Header className="d-flex justify-content-between">
                                        <span>Articles du Lot: {selectedLot.nom_lot}</span>
                                        <Button size="sm" variant="primary" onClick={() => setShowAddArticleModal(true)}>
                                            + Ajouter Article
                                        </Button>
                                    </Card.Header>
                                    <Card.Body>
                                        <Table striped bordered hover>
                                            <thead>
                                                <tr>
                                                    <th>Article</th>
                                                    <th>Qté Globale</th>
                                                    <th>Prix Unit.</th>
                                                    <th>Bénéficiaires</th>
                                                    <th>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {lotArticles.map(art => (
                                                    <tr key={art.id_lot_article}>
                                                        <td>{art.designation}</td>
                                                        <td>{art.qte_globale}</td>
                                                        <td>{art.prix_unitaire?.toFixed(2)}</td>
                                                        <td>
                                                            {art.repartition?.length > 0 ? (
                                                                <div>
                                                                    {art.repartition.map((rep, idx) => (
                                                                        <Badge key={idx} bg="info" className="me-1">
                                                                            {rep.nom}: {rep.qte}
                                                                        </Badge>
                                                                    ))}
                                                                </div>
                                                            ) : (
                                                                <span className="text-muted">Non réparti</span>
                                                            )}
                                                        </td>
                                                        <td>
                                                            <Button
                                                                size="sm"
                                                                variant="outline-primary"
                                                                onClick={() => handleOpenAllocateModal(art)}
                                                            >
                                                                Répartir
                                                            </Button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>
                                    </Card.Body>
                                </Card>
                            ) : (
                                <Alert variant="info">Sélectionnez un lot pour voir ses articles</Alert>
                            )}
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            {/* Modal Créer Lot */}
            <Modal show={showCreateLotModal} onHide={() => setShowCreateLotModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>Créer un Nouveau Lot</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>Nom du Lot *</Form.Label>
                            <Form.Control
                                type="text"
                                value={newLot.nom_lot}
                                onChange={(e) => setNewLot({ ...newLot, nom_lot: e.target.value })}
                                placeholder="Ex: Bizerte"
                                required
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Préfixe *</Form.Label>
                            <Form.Control
                                type="text"
                                value={newLot.prefixe}
                                onChange={(e) => setNewLot({ ...newLot, prefixe: e.target.value })}
                                placeholder="Ex: B"
                                maxLength={5}
                                required
                            />
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowCreateLotModal(false)}>Annuler</Button>
                    <Button variant="primary" onClick={handleCreateLot}>Créer</Button>
                </Modal.Footer>
            </Modal>

            {/* Modal Ajouter Article */}
            <Modal show={showAddArticleModal} onHide={() => setShowAddArticleModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Ajouter un Article à l'Achat</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>Article *</Form.Label>
                            <Form.Select
                                value={newArticle.codart}
                                onChange={(e) => setNewArticle({ ...newArticle, codart: e.target.value })}
                                required
                            >
                                <option value="">Sélectionner...</option>
                                {availableArticles.map(art => (
                                    <option key={art.codart} value={art.codart}>
                                        {art.designation}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Prix Unitaire *</Form.Label>
                                    <Form.Control
                                        type="number"
                                        step="0.01"
                                        value={newArticle.prix}
                                        onChange={(e) => setNewArticle({ ...newArticle, prix: e.target.value })}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Unité</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={newArticle.unite}
                                        onChange={(e) => setNewArticle({ ...newArticle, unite: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowAddArticleModal(false)}>Annuler</Button>
                    <Button variant="primary" onClick={handleAddArticleToMarche}>Ajouter</Button>
                </Modal.Footer>
            </Modal>

            {/* Modal Répartir aux Bénéficiaires */}
            <Modal show={showAllocateModal} onHide={() => setShowAllocateModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Répartir aux Bénéficiaires</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedArticle && (
                        <div className="mb-3">
                            <strong>Article:</strong> {selectedArticle.designation}
                            <br />
                            <strong>Quantité globale:</strong> {selectedArticle.qte_globale}
                        </div>
                    )}
                    <Table>
                        <thead>
                            <tr>
                                <th>Bénéficiaire</th>
                                <th>Quantité</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {allocations.map((alloc, idx) => (
                                <tr key={idx}>
                                    <td>
                                        <Form.Select
                                            value={alloc.id_beneficiaire}
                                            onChange={(e) => handleAllocationChange(idx, 'id_beneficiaire', e.target.value)}
                                        >
                                            <option value="">Sélectionner...</option>
                                            {beneficiaires.map(b => (
                                                <option key={b.codbeni} value={b.codbeni}>
                                                    {b.beneficiaire}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </td>
                                    <td>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            value={alloc.qte}
                                            onChange={(e) => handleAllocationChange(idx, 'qte', e.target.value)}
                                            placeholder="Quantité"
                                        />
                                    </td>
                                    <td>
                                        {allocations.length > 1 && (
                                            <Button
                                                size="sm"
                                                variant="danger"
                                                onClick={() => setAllocations(allocations.filter((_, i) => i !== idx))}
                                            >
                                                ×
                                            </Button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                    <Button size="sm" variant="outline-primary" onClick={handleAddAllocationRow}>
                        + Ajouter Bénéficiaire
                                    </Button>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowAllocateModal(false)}>Annuler</Button>
                    <Button variant="primary" onClick={handleSaveAllocations}>Sauvegarder</Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default AchatArticlesPage;

