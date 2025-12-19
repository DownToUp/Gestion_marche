import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Card, Form, Button, Alert, Table, Row, Col, Badge } from 'react-bootstrap';
import { getCommandesByMarche } from '../../services/commande.service';
import { getCommandeById } from '../../services/commande.service';
import { createReception } from '../../services/reception.service';

const ReceptionCreatePage = () => {
    const { id } = useParams(); // id_marche
    const navigate = useNavigate();
    const [commandes, setCommandes] = useState([]);
    const [selectedCommande, setSelectedCommande] = useState(null);
    const [commandeDetails, setCommandeDetails] = useState(null);
    const [receptionArticles, setReceptionArticles] = useState({}); // { codart: quantity }
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [formData, setFormData] = useState({
        reference_bl: '',
        date_bl: new Date().toISOString().split('T')[0],
        reference_pv: '',
        date_reception: new Date().toISOString().split('T')[0],
        observation: ''
    });

    useEffect(() => {
        loadCommandes();
    }, [id]);

    const loadCommandes = async () => {
        try {
            setLoading(true);
            const response = await getCommandesByMarche(id);
            setCommandes(response.data || []);
        } catch (err) {
            setError('Erreur lors du chargement des commandes');
        } finally {
            setLoading(false);
        }
    };

    const handleSelectCommande = async (commandeId) => {
        try {
            const response = await getCommandeById(commandeId);
            setSelectedCommande(response.data.commande);
            setCommandeDetails(response.data);
            
            // Initialiser les quantités reçues à 0
            const articles = {};
            response.data.articles.forEach(art => {
                articles[art.codart] = 0;
            });
            setReceptionArticles(articles);
        } catch (err) {
            setError('Erreur lors du chargement des détails de la commande');
        }
    };

    const handleQuantityChange = (codart, maxQte, value) => {
        const qte = parseFloat(value) || 0;
        if (qte > maxQte) {
            setError(`La quantité reçue ne peut pas dépasser la quantité commandée (${maxQte})`);
            return;
        }
        if (qte < 0) {
            setError('La quantité doit être positive');
            return;
        }
        
        setReceptionArticles(prev => ({
            ...prev,
            [codart]: qte
        }));
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!selectedCommande) {
            setError('Veuillez sélectionner une commande');
            return;
        }

        const articles = Object.entries(receptionArticles)
            .filter(([_, qte]) => qte > 0)
            .map(([codart, quantite]) => {
                const art = commandeDetails.articles.find(a => a.codart === codart);
                return {
                    codart: codart,
                    quantite: quantite,
                    id_lot_article_benef: art?.id_lot_article_benef || null
                };
            });

        if (articles.length === 0) {
            setError('Veuillez saisir au moins une quantité reçue');
            return;
        }

        setSubmitting(true);
        try {
            const data = {
                id_commande: selectedCommande.numcommande,
                reference_bl: formData.reference_bl,
                date_bl: formData.date_bl,
                reference_pv: formData.reference_pv,
                date_reception: formData.date_reception,
                observation: formData.observation,
                articles: articles
            };

            const response = await createReception(data);
            setSuccess(`PV de réception créé avec succès ! ID: ${response.data.id_reception}`);
            
            setTimeout(() => {
                navigate(`/livraisons/${response.data.id_reception}`);
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.error || 'Erreur lors de la création du PV de réception');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <Container className="mt-4"><Alert>Chargement...</Alert></Container>;

    return (
        <Container className="mt-4">
            <Card>
                <Card.Header>
                    <h4>Créer un PV de Réception</h4>
                </Card.Header>
                <Card.Body>
                    {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
                    {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

                    <Form onSubmit={handleSubmit}>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Commande *</Form.Label>
                                    <Form.Select
                                        value={selectedCommande?.numcommande || ''}
                                        onChange={(e) => handleSelectCommande(e.target.value)}
                                        required
                                    >
                                        <option value="">Sélectionner une commande...</option>
                                        {commandes.map(cmd => (
                                            <option key={cmd.numcommande} value={cmd.numcommande}>
                                                {cmd.reference || `CMD-${cmd.numcommande}`} - {cmd.datcommande}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        {selectedCommande && commandeDetails && (
                            <>
                                <Card className="mb-3">
                                    <Card.Header>
                                        <h5>Informations Commande</h5>
                                    </Card.Header>
                                    <Card.Body>
                                        <Row>
                                            <Col md={6}>
                                                <strong>Référence:</strong> {selectedCommande.reference || `CMD-${selectedCommande.numcommande}`}
                                            </Col>
                                            <Col md={6}>
                                                <strong>Date:</strong> {selectedCommande.datcommande}
                                            </Col>
                                        </Row>
                                    </Card.Body>
                                </Card>

                                <Card className="mb-3">
                                    <Card.Header>
                                        <h5>Articles de la Commande</h5>
                                    </Card.Header>
                                    <Card.Body>
                                        <Table striped bordered hover>
                                            <thead>
                                                <tr>
                                                    <th>Article</th>
                                                    <th>Quantité Commandée</th>
                                                    <th>Prix Unit.</th>
                                                    <th>Quantité Reçue *</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {commandeDetails.articles.map(art => {
                                                    const qteCommandee = parseFloat(art.quantite || 0);
                                                    const qteRecue = receptionArticles[art.codart] || 0;

                                                    return (
                                                        <tr key={art.codart}>
                                                            <td>{art.designation || art.codart}</td>
                                                            <td>
                                                                <Badge bg="primary">{qteCommandee}</Badge>
                                                            </td>
                                                            <td>{art.prix_unitaire?.toFixed(2) || '0.00'}</td>
                                                            <td>
                                                                <Form.Control
                                                                    type="number"
                                                                    step="0.01"
                                                                    min="0"
                                                                    max={qteCommandee}
                                                                    value={qteRecue}
                                                                    onChange={(e) => handleQuantityChange(
                                                                        art.codart,
                                                                        qteCommandee,
                                                                        e.target.value
                                                                    )}
                                                                    placeholder="0"
                                                                    required
                                                                />
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </Table>
                                    </Card.Body>
                                </Card>
                            </>
                        )}

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Référence BL</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.reference_bl}
                                        onChange={(e) => setFormData({ ...formData, reference_bl: e.target.value })}
                                        placeholder="Ex: BL-001"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Date BL</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={formData.date_bl}
                                        onChange={(e) => setFormData({ ...formData, date_bl: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>N° PV *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.reference_pv}
                                        onChange={(e) => setFormData({ ...formData, reference_pv: e.target.value })}
                                        placeholder="Ex: PV-001"
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Date Réception *</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={formData.date_reception}
                                        onChange={(e) => setFormData({ ...formData, date_reception: e.target.value })}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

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
                            <Button type="submit" variant="primary" disabled={submitting || !selectedCommande}>
                                {submitting ? 'Création...' : 'Créer le PV de Réception'}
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

export default ReceptionCreatePage;


