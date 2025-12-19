import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Card, Form, Button, Alert, Row, Col } from 'react-bootstrap';
import { createMarche } from '../../services/marche.service';
import { getAllFournisseurs } from '../../services/fournisseur.service';
import { getAllFamilles } from '../../services/famille.service';

const AchatCreatePage = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [fournisseurs, setFournisseurs] = useState([]);
    const [familles, setFamilles] = useState([]);

    const [formData, setFormData] = useState({
        reference: '',
        type_achat: 'MARCHE',
        objet: '',
        date_marche: new Date().toISOString().split('T')[0],
        montant: '',
        codfour: '',
        codfam: '',
        observation: ''
    });

    useEffect(() => {
        loadFournisseurs();
        loadFamilles();
    }, []);

    const loadFournisseurs = async () => {
        try {
            const response = await getAllFournisseurs();
            setFournisseurs(response.data || []);
        } catch (err) {
            console.error('Erreur chargement fournisseurs', err);
        }
    };

    const loadFamilles = async () => {
        try {
            const response = await getAllFamilles();
            setFamilles(response.data || []);
        } catch (err) {
            console.error('Erreur chargement familles', err);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);

        try {
            const data = {
                ...formData,
                codfour: parseInt(formData.codfour),
                codfam: parseInt(formData.codfam),
                montant: parseFloat(formData.montant)
            };

            const response = await createMarche(data);
            setSuccess(`Achat créé avec succès ! ID: ${response.data.id_marche || response.data.id}`);
            
            setTimeout(() => {
                navigate(`/marches/${response.data.id_marche || response.data.id}`);
            }, 1500);
        } catch (err) {
            setError(err.response?.data?.error || 'Erreur lors de la création de l\'achat');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container className="mt-4">
            <Card>
                <Card.Header>
                    <h3>Créer un Nouvel Achat</h3>
                </Card.Header>
                <Card.Body>
                    {error && <Alert variant="danger">{error}</Alert>}
                    {success && <Alert variant="success">{success}</Alert>}

                    <Form onSubmit={handleSubmit}>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Type d'achat *</Form.Label>
                                    <Form.Select
                                        name="type_achat"
                                        value={formData.type_achat}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="MARCHE">MARCHÉ</option>
                                        <option value="BCM">BCM</option>
                                        <option value="AVENANT">AVENANT</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Référence *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="reference"
                                        value={formData.reference}
                                        onChange={handleChange}
                                        required
                                        placeholder="Ex: M-001"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Objet *</Form.Label>
                            <Form.Control
                                type="text"
                                name="objet"
                                value={formData.objet}
                                onChange={handleChange}
                                required
                                placeholder="Objet de l'achat"
                            />
                        </Form.Group>

                        <Row>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Date *</Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="date_marche"
                                        value={formData.date_marche}
                                        onChange={handleChange}
                                        required
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Montant *</Form.Label>
                                    <Form.Control
                                        type="number"
                                        step="0.01"
                                        name="montant"
                                        value={formData.montant}
                                        onChange={handleChange}
                                        required
                                        placeholder="0.00"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Fournisseur *</Form.Label>
                                    <Form.Select
                                        name="codfour"
                                        value={formData.codfour}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Sélectionner...</option>
                                        {fournisseurs.map(f => (
                                            <option key={f.codfour} value={f.codfour}>
                                                {f.designation}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Famille *</Form.Label>
                                    <Form.Select
                                        name="codfam"
                                        value={formData.codfam}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Sélectionner...</option>
                                        {familles.map(f => (
                                            <option key={f.codfam} value={f.codfam}>
                                                {f.famille}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Observation</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                name="observation"
                                value={formData.observation}
                                onChange={handleChange}
                                placeholder="Observations..."
                            />
                        </Form.Group>

                        <div className="d-flex gap-2">
                            <Button type="submit" variant="primary" disabled={loading}>
                                {loading ? 'Création...' : 'Créer l\'Achat'}
                            </Button>
                            <Button type="button" variant="secondary" onClick={() => navigate('/marches')}>
                                Annuler
                            </Button>
                        </div>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
};

export default AchatCreatePage;

