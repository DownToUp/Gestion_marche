import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Card, Form, Button, Alert, Table, Row, Col, Badge } from 'react-bootstrap';
import { getMarcheById } from '../../services/marche.service';
import { getLotsByMarche, getLotArticles } from '../../services/lot.service';
import { getAllBeneficiaires } from '../../services/beneficiaire.service';
import { createCommande } from '../../services/commande.service';

const CommandeCreatePageV2 = () => {
    const { id } = useParams(); // id_marche
    const navigate = useNavigate();
    const [marche, setMarche] = useState(null);
    const [lots, setLots] = useState([]);
    const [beneficiaires, setBeneficiaires] = useState([]);
    const [selectedLot, setSelectedLot] = useState(null);
    const [selectedBeneficiaire, setSelectedBeneficiaire] = useState(null);
    const [availableArticles, setAvailableArticles] = useState([]);
    const [selectedArticles, setSelectedArticles] = useState({}); // { id_lot_article_benef: quantity }
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [formData, setFormData] = useState({
        reference: '',
        date_commande: new Date().toISOString().split('T')[0],
        observation: ''
    });

    useEffect(() => {
        loadData();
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

    const handleSelectLot = async (lot) => {
        setSelectedLot(lot);
        setSelectedBeneficiaire(null);
        setSelectedArticles({});
        setAvailableArticles([]);
        
        try {
            const response = await getLotArticles(lot.id_lot);
            setAvailableArticles(response.data || []);
        } catch (err) {
            setError('Erreur lors du chargement des articles du lot');
        }
    };

    const handleSelectBeneficiaire = (benefId) => {
        setSelectedBeneficiaire(benefId);
        setSelectedArticles({});
        
        // Filtrer les articles disponibles pour ce bénéficiaire
        const filtered = availableArticles.filter(art => 
            art.repartition?.some(rep => rep.id_beneficiaire === parseInt(benefId))
        );
        setAvailableArticles(filtered);
    };

    const handleArticleQuantityChange = (id_lot_article_benef, maxQte, value) => {
        const qte = parseFloat(value) || 0;
        if (qte > maxQte) {
            setError(`La quantité ne peut pas dépasser ${maxQte}`);
            return;
        }
        if (qte < 0) {
            setError('La quantité doit être positive');
            return;
        }
        
        setSelectedArticles(prev => ({
            ...prev,
            [id_lot_article_benef]: qte
        }));
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!selectedLot || !selectedBeneficiaire) {
            setError('Veuillez sélectionner un lot et un bénéficiaire');
            return;
        }

        const articles = Object.entries(selectedArticles)
            .filter(([_, qte]) => qte > 0)
            .map(([repartitionKey, quantite]) => {
                const [id_lot_article, _] = repartitionKey.split('_');
                const art = availableArticles.find(a => a.id_lot_article === parseInt(id_lot_article));
                const repartition = art?.repartition?.find(r => r.id_beneficiaire === parseInt(selectedBeneficiaire));
                return {
                    codart: art?.codart || '',
                    quantite: quantite,
                    id_lot_article_benef: repartition?.id_lot_article_benef || null
                };
            });

        if (articles.length === 0) {
            setError('Veuillez sélectionner au moins un article');
            return;
        }

        setSubmitting(true);
        try {
            const data = {
                id_marche: parseInt(id),
                id_lot: selectedLot.id_lot,
                id_beneficiaire: parseInt(selectedBeneficiaire),
                reference: formData.reference,
                date_commande: formData.date_commande,
                observation: formData.observation,
                articles: articles
            };

            const response = await createCommande(data);
            setSuccess(`Commande créée avec succès ! N°: ${response.data.numcommande}`);
            
            setTimeout(() => {
                navigate(`/marches/${id}`);
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.error || 'Erreur lors de la création de la commande');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <Container className="mt-4"><Alert>Chargement...</Alert></Container>;

    return (
        <Container className="mt-4">
            <Card>
                <Card.Header>
                    <h4>Créer une Commande - {marche?.reference}</h4>
                </Card.Header>
                <Card.Body>
                    {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
                    {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

                    <Form onSubmit={handleSubmit}>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Lot *</Form.Label>
                                    <Form.Select
                                        value={selectedLot?.id_lot || ''}
                                        onChange={(e) => {
                                            const lot = lots.find(l => l.id_lot === parseInt(e.target.value));
                                            if (lot) handleSelectLot(lot);
                                        }}
                                        required
                                    >
                                        <option value="">Sélectionner un lot...</option>
                                        {lots.map(lot => (
                                            <option key={lot.id_lot} value={lot.id_lot}>
                                                {lot.nom_lot} ({lot.ref_lot})
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bénéficiaire *</Form.Label>
                                    <Form.Select
                                        value={selectedBeneficiaire || ''}
                                        onChange={(e) => handleSelectBeneficiaire(e.target.value)}
                                        required
                                        disabled={!selectedLot}
                                    >
                                        <option value="">Sélectionner un bénéficiaire...</option>
                                        {beneficiaires.map(b => (
                                            <option key={b.codbeni} value={b.codbeni}>
                                                {b.beneficiaire}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Référence Commande *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.reference}
                                        onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                                        required
                                        placeholder="Ex: CMD-001"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Date Commande *</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={formData.date_commande}
                                        onChange={(e) => setFormData({ ...formData, date_commande: e.target.value })}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        {selectedLot && selectedBeneficiaire && availableArticles.length > 0 && (
                            <Card className="mb-3">
                                <Card.Header>
                                    <h5>Articles Disponibles</h5>
                                    <small className="text-muted">
                                        Lot: {selectedLot.nom_lot} | Bénéficiaire: {
                                            beneficiaires.find(b => b.codbeni === parseInt(selectedBeneficiaire))?.beneficiaire
                                        }
                                    </small>
                                </Card.Header>
                                <Card.Body>
                                    <Table striped bordered hover>
                                        <thead>
                                            <tr>
                                                <th>Article</th>
                                                <th>Quantité Disponible</th>
                                                <th>Prix Unit.</th>
                                                <th>Quantité à Commander</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {availableArticles.map(art => {
                                                const repartition = art.repartition?.find(r => 
                                                    r.id_beneficiaire === parseInt(selectedBeneficiaire)
                                                );
                                                // Note: id_lot_article_benef peut ne pas être dans repartition
                                                // On utilise l'index ou on génère un ID unique
                                                const repartitionKey = `${art.id_lot_article}_${selectedBeneficiaire}`;
                                                const maxQte = parseFloat(repartition?.qte || 0);
                                                const selectedQte = selectedArticles[repartitionKey] || 0;

                                                return (
                                                    <tr key={art.id_lot_article}>
                                                        <td>{art.designation}</td>
                                                        <td>
                                                            <Badge bg="info">{maxQte}</Badge>
                                                        </td>
                                                        <td>{art.prix_unitaire?.toFixed(2)}</td>
                                                        <td>
                                                            <Form.Control
                                                                type="number"
                                                                step="0.01"
                                                                min="0"
                                                                max={maxQte}
                                                                value={selectedQte}
                                                                onChange={(e) => handleArticleQuantityChange(
                                                                    repartitionKey,
                                                                    maxQte,
                                                                    e.target.value
                                                                )}
                                                                placeholder="0"
                                                            />
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </Table>
                                </Card.Body>
                            </Card>
                        )}

                        <Form.Group className="mb-3">
                            <Form.Label>Observation</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                value={formData.observation}
                                onChange={(e) => setFormData({ ...formData, observation: e.target.value })}
                                placeholder="Observations..."
                            />
                        </Form.Group>

                        <div className="d-flex gap-2">
                            <Button type="submit" variant="primary" disabled={submitting || !selectedLot || !selectedBeneficiaire}>
                                {submitting ? 'Création...' : 'Créer la Commande'}
                            </Button>
                            <Button type="button" variant="secondary" onClick={() => navigate(`/marches/${id}`)}>
                                Annuler
                            </Button>
                        </div>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
};

export default CommandeCreatePageV2;

