import React, { useState, useEffect } from 'react';
import { Form, Button, Container, Row, Col, Alert, Card, Table } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import * as marcheService from '../../services/marche.service';
import * as lotService from '../../services/lot.service';
import * as commandeService from '../../services/commande.service';

const CommandeCreatePage = () => {
    const navigate = useNavigate();

    // Data Lists
    const [marches, setMarches] = useState([]);
    const [lots, setLots] = useState([]);
    const [beneficiaires, setBeneficiaires] = useState([]);
    const [filteredArticles, setFilteredArticles] = useState([]);

    // Form State
    const [formData, setFormData] = useState({
        reference: '',
        date_commande: new Date().toISOString().split('T')[0],
        observation: '',
        id_marche: '',
        id_lot: '',
        codbeni: '',
        selectedArticles: {} // { codart: quantity }
    });

    // Status State
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        loadMarches();
        // Generate auto reference
        const autoRef = `CMD-${Date.now()}`;
        setFormData(prev => ({ ...prev, reference: autoRef }));
    }, []);

    const loadMarches = async () => {
        try {
            const res = await marcheService.getAllMarches();
            setMarches(res.data.marches || res.data || []);
        } catch (err) {
            setError("Erreur lors du chargement des marchés.");
        }
    };

    const handleMarcheChange = async (marcheId) => {
        setFormData(prev => ({ ...prev, id_marche: marcheId, id_lot: '', codbeni: '', selectedArticles: {} }));
        setLots([]);
        setBeneficiaires([]);
        setFilteredArticles([]);

        if (!marcheId) return;

        try {
            const lotsRes = await lotService.getLotsByMarche(marcheId);
            setLots(lotsRes.data || []);
        } catch (err) {
            setError("Erreur lors du chargement des lots.");
        }
    };

    const handleLotChange = async (lotId) => {
        setFormData(prev => ({ ...prev, id_lot: lotId, codbeni: '', selectedArticles: {} }));
        setBeneficiaires([]);
        setFilteredArticles([]);

        if (!lotId || !formData.id_marche) return;

        try {
            const benRes = await marcheService.getBeneficiairesByLot(formData.id_marche, lotId);
            setBeneficiaires(benRes.data || []);
        } catch (err) {
            setError("Erreur lors du chargement des bénéficiaires.");
        }
    };

    const handleBeneficiaireChange = async (codbeni) => {
        setFormData(prev => ({ ...prev, codbeni, selectedArticles: {} }));
        setFilteredArticles([]);

        if (!codbeni || !formData.id_lot || !formData.id_marche) return;

        try {
            const artRes = await marcheService.getArticlesByLotAndBeneficiaire(formData.id_marche, formData.id_lot, codbeni);
            setFilteredArticles(artRes.data || []);
        } catch (err) {
            setError("Erreur lors du chargement des articles.");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        if (!formData.id_marche) {
            setError("Veuillez sélectionner un marché.");
            return;
        }

        if (!formData.id_lot) {
            setError("Veuillez sélectionner un lot.");
            return;
        }

        if (!formData.codbeni) {
            setError("Veuillez sélectionner un bénéficiaire.");
            return;
        }

        const articlesToOrder = Object.entries(formData.selectedArticles)
            .filter(([_, qte]) => qte > 0)
            .map(([codart, qte]) => ({ codart, quantite: parseFloat(qte) }));

        if (articlesToOrder.length === 0) {
            setError("Veuillez sélectionner au moins un article avec une quantité.");
            return;
        }

        const payload = {
            id_marche: formData.id_marche,
            reference: formData.reference,
            date_commande: formData.date_commande,
            observation: formData.observation,
            articles: articlesToOrder,
            id_lot: formData.id_lot,
            codbeni: formData.codbeni
        };

        try {
            setLoading(true);
            await commandeService.createCommande(payload);
            alert("Commande créée avec succès !");
            navigate('/commandes');
        } catch (err) {
            setError(err.response?.data?.error || "Erreur lors de la création de la commande.");
        } finally {
            setLoading(false);
        }
    };

    const selectedMarche = marches.find(m => m.id_marche === parseInt(formData.id_marche));

    return (
        <Container className="mt-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>Nouvelle Commande</h2>
                <Link to="/commandes" className="btn btn-secondary">
                    <i className="bi bi-arrow-left me-2"></i>Retour
                </Link>
            </div>

            {error && <Alert variant="danger" dismissible onClose={() => setError(null)}>{error}</Alert>}

            <Form onSubmit={handleSubmit}>
                {/* Auto-generated Info */}
                <Card className="mb-4 bg-light">
                    <Card.Body>
                        <Row>
                            <Col md={6}>
                                <small className="text-muted">Numéro de Commande</small>
                                <div className="fw-bold fs-5">{formData.reference}</div>
                            </Col>
                            <Col md={6}>
                                <small className="text-muted">Date de Création</small>
                                <div className="fw-bold fs-5">{new Date(formData.date_commande).toLocaleDateString('fr-TN')}</div>
                            </Col>
                        </Row>
                    </Card.Body>
                </Card>

                {/* Marché Selection */}
                <Card className="mb-4">
                    <Card.Header><strong>1. Sélection du Marché</strong></Card.Header>
                    <Card.Body>
                        <Form.Group>
                            <Form.Label>Marché <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                                value={formData.id_marche}
                                onChange={(e) => handleMarcheChange(e.target.value)}
                                required
                            >
                                <option value="">-- Sélectionner un marché --</option>
                                {marches.map(m => (
                                    <option key={m.id_marche} value={m.id_marche}>
                                        {m.reference} - {m.objet}
                                    </option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                    </Card.Body>
                </Card>

                {/* Lot & Beneficiaire Selection */}
                {formData.id_marche && (
                    <Card className="mb-4">
                        <Card.Header><strong>2. Sélection du Lot et Bénéficiaire</strong></Card.Header>
                        <Card.Body>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Lot <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.id_lot}
                                            onChange={(e) => handleLotChange(e.target.value)}
                                            required
                                        >
                                            <option value="">-- Sélectionner un lot --</option>
                                            {lots.map(lot => (
                                                <option key={lot.id_lot} value={lot.id_lot}>
                                                    {lot.numero_lot} - {lot.designation}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Bénéficiaire <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={formData.codbeni}
                                            onChange={(e) => handleBeneficiaireChange(e.target.value)}
                                            disabled={!formData.id_lot}
                                            required
                                        >
                                            <option value="">-- Sélectionner un bénéficiaire --</option>
                                            {beneficiaires.map(ben => (
                                                <option key={ben.codbeni} value={ben.codbeni}>
                                                    {ben.nom_beneficiaire}
                                                </option>
                                            ))}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>
                )}

                {/* Articles Selection */}
                {formData.codbeni && (
                    <Card className="mb-4">
                        <Card.Header><strong>3. Sélection des Articles</strong></Card.Header>
                        <Card.Body>
                            {filteredArticles.length === 0 ? (
                                <Alert variant="info">Aucun article disponible pour ce lot et bénéficiaire.</Alert>
                            ) : (
                                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                                    <Table striped bordered hover size="sm">
                                        <thead className="table-light sticky-top" style={{ top: 0 }}>
                                            <tr>
                                                <th>Article</th>
                                                <th className="text-end" style={{ width: '150px' }}>Qté Disponible</th>
                                                <th className="text-end" style={{ width: '150px' }}>Qté à Commander</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredArticles.map(art => (
                                                <tr key={art.codart}>
                                                    <td>
                                                        <div className="form-check">
                                                            <input
                                                                className="form-check-input"
                                                                type="checkbox"
                                                                id={`chk-${art.codart}`}
                                                                checked={!!formData.selectedArticles[art.codart]}
                                                                onChange={e => {
                                                                    const newSel = { ...formData.selectedArticles };
                                                                    if (e.target.checked) {
                                                                        newSel[art.codart] = '';
                                                                    } else {
                                                                        delete newSel[art.codart];
                                                                    }
                                                                    setFormData({ ...formData, selectedArticles: newSel });
                                                                }}
                                                            />
                                                            <label className="form-check-label" htmlFor={`chk-${art.codart}`}>
                                                                {art.codart} - {art.designation}
                                                            </label>
                                                        </div>
                                                    </td>
                                                    <td className="text-end">{Number(art.qte_disponible).toLocaleString()}</td>
                                                    <td>
                                                        {formData.selectedArticles[art.codart] !== undefined && (
                                                            <Form.Control
                                                                size="sm"
                                                                type="number"
                                                                value={formData.selectedArticles[art.codart]}
                                                                onChange={e => {
                                                                    setFormData({
                                                                        ...formData,
                                                                        selectedArticles: {
                                                                            ...formData.selectedArticles,
                                                                            [art.codart]: e.target.value
                                                                        }
                                                                    });
                                                                }}
                                                                min="0.01"
                                                                step="0.01"
                                                                max={art.qte_disponible}
                                                                placeholder="Qté"
                                                                required
                                                            />
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            )}
                        </Card.Body>
                    </Card>
                )}

                {/* Observation */}
                <Card className="mb-4">
                    <Card.Header><strong>4. Informations Complémentaires</strong></Card.Header>
                    <Card.Body>
                        <Form.Group>
                            <Form.Label>Observation</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                value={formData.observation}
                                onChange={(e) => setFormData({ ...formData, observation: e.target.value })}
                                placeholder="Remarques ou instructions particulières..."
                            />
                        </Form.Group>
                    </Card.Body>
                </Card>

                {/* Submit Buttons */}
                <div className="d-flex justify-content-end gap-2">
                    <Link to="/commandes" className="btn btn-secondary">Annuler</Link>
                    <Button variant="primary" type="submit" disabled={loading}>
                        {loading ? 'Création en cours...' : 'Créer la Commande'}
                    </Button>
                </div>
            </Form>
        </Container>
    );
};

export default CommandeCreatePage;
