import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Card, Button, Alert, Table, Badge, Row, Col } from 'react-bootstrap';
import { getReceptionsByMarche, getReceptionDetail } from '../../services/reception.service';
import { openFicheLivraison, generateFicheLivraison } from '../../services/livraison.service';
import { getMarcheById } from '../../services/marche.service';

const FicheLivraisonPage = () => {
    const { id } = useParams(); // id_marche ou id_reception
    const navigate = useNavigate();
    const [marche, setMarche] = useState(null);
    const [receptions, setReceptions] = useState([]);
    const [selectedReception, setSelectedReception] = useState(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        // Si c'est un ID de réception, charger directement
        if (id && !isNaN(id) && id.length < 5) {
            loadReceptionDetail(id);
        } else {
            // Sinon, c'est un ID de marché
            loadData();
        }
    }, [id]);

    const loadData = async () => {
        try {
            setLoading(true);
            const [marcheRes, receptionsRes] = await Promise.all([
                getMarcheById(id),
                getReceptionsByMarche(id)
            ]);
            setMarche(marcheRes.data);
            setReceptions(receptionsRes.data || []);
        } catch (err) {
            setError('Erreur lors du chargement des données');
        } finally {
            setLoading(false);
        }
    };

    const loadReceptionDetail = async (receptionId) => {
        try {
            setLoading(true);
            const response = await getReceptionDetail(receptionId);
            setSelectedReception(response.data);
            if (response.data.reception?.id_marche) {
                const marcheRes = await getMarcheById(response.data.reception.id_marche);
                setMarche(marcheRes.data);
            }
        } catch (err) {
            setError('Erreur lors du chargement de la réception');
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateFiche = async (receptionId) => {
        try {
            setGenerating(true);
            setError('');
            await generateFicheLivraison(receptionId);
            setSuccess('Fiche de livraison générée et téléchargée');
        } catch (err) {
            setError(err.response?.data?.error || 'Erreur lors de la génération de la fiche');
        } finally {
            setGenerating(false);
        }
    };

    const handleOpenFiche = (receptionId) => {
        openFicheLivraison(receptionId);
    };

    if (loading) return <Container className="mt-4"><Alert>Chargement...</Alert></Container>;

    return (
        <Container className="mt-4">
            <Card>
                <Card.Header className="d-flex justify-content-between align-items-center">
                    <div>
                        <h4>Fiches de Livraison</h4>
                        {marche && <small className="text-muted">{marche.reference} - {marche.type_achat}</small>}
                    </div>
                    <Button variant="secondary" onClick={() => navigate(`/marches/${marche?.id || id}`)}>
                        Retour
                    </Button>
                </Card.Header>
                <Card.Body>
                    {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
                    {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

                    {selectedReception ? (
                        <Card>
                            <Card.Header>
                                <h5>Détails de la Réception</h5>
                            </Card.Header>
                            <Card.Body>
                                <Row className="mb-3">
                                    <Col md={6}>
                                        <strong>N° PV:</strong> {selectedReception.reception?.reference_pv || 'N/A'}
                                    </Col>
                                    <Col md={6}>
                                        <strong>Date Réception:</strong> {selectedReception.reception?.date_reception || 'N/A'}
                                    </Col>
                                </Row>
                                
                                {selectedReception.lines && selectedReception.lines.length > 0 && (
                                    <Table striped bordered hover>
                                        <thead>
                                            <tr>
                                                <th>Article</th>
                                                <th>Quantité Reçue</th>
                                                <th>Prix Unit.</th>
                                                <th>Total</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedReception.lines.map((line, idx) => (
                                                <tr key={idx}>
                                                    <td>{line.designation || line.codart}</td>
                                                    <td>{line.quantite}</td>
                                                    <td>{line.prix_unitaire?.toFixed(2)}</td>
                                                    <td>{(parseFloat(line.quantite) * parseFloat(line.prix_unitaire || 0)).toFixed(2)}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                )}

                                <div className="d-flex gap-2 mt-3">
                                    <Button
                                        variant="primary"
                                        onClick={() => handleGenerateFiche(selectedReception.reception?.id)}
                                        disabled={generating}
                                    >
                                        {generating ? 'Génération...' : 'Télécharger Fiche PDF'}
                                    </Button>
                                    <Button
                                        variant="outline-primary"
                                        onClick={() => handleOpenFiche(selectedReception.reception?.id)}
                                    >
                                        Ouvrir dans Nouvel Onglet
                                    </Button>
                                </div>
                            </Card.Body>
                        </Card>
                    ) : (
                        <>
                            {receptions.length === 0 ? (
                                <Alert variant="info">
                                    Aucune réception trouvée. Créez d'abord un PV de réception.
                                </Alert>
                            ) : (
                                <Table striped bordered hover>
                                    <thead>
                                        <tr>
                                            <th>N° PV</th>
                                            <th>Date Réception</th>
                                            <th>Référence BL</th>
                                            <th>Commande</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {receptions.map(rec => (
                                            <tr key={rec.id}>
                                                <td>{rec.reference_pv || 'N/A'}</td>
                                                <td>{rec.date_reception || 'N/A'}</td>
                                                <td>{rec.reference_bl || 'N/A'}</td>
                                                <td>
                                                    <Badge bg="info">
                                                        {rec.id_commande ? `CMD-${rec.id_commande}` : 'N/A'}
                                                    </Badge>
                                                </td>
                                                <td>
                                                    <div className="d-flex gap-2">
                                                        <Button
                                                            size="sm"
                                                            variant="primary"
                                                            onClick={() => handleGenerateFiche(rec.id)}
                                                            disabled={generating}
                                                        >
                                                            PDF
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="outline-primary"
                                                            onClick={() => loadReceptionDetail(rec.id)}
                                                        >
                                                            Détails
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            )}
                        </>
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
};

export default FicheLivraisonPage;


