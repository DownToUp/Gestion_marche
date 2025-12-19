import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Card, Table, Spinner, Alert, Row, Col, Badge } from 'react-bootstrap';
import { getMarcheDetail } from '../../services/marche.service';

const MarcheDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchDetail = async () => {
            try {
                setLoading(true);
                const res = await getMarcheDetail(id);
                setData(res.data);
            } catch (err) {
                setError('Erreur lors du chargement des détails du marché.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchDetail();
    }, [id]);

    if (loading) {
        return (
            <Container className="text-center mt-5">
                <Spinner animation="border" role="status">
                    <span className="visually-hidden">Chargement...</span>
                </Spinner>
            </Container>
        );
    }

    if (error) {
        return <Container className="mt-4"><Alert variant="danger">{error}</Alert></Container>;
    }

    if (!data) {
        return <Container className="mt-4"><Alert variant="warning">Aucune donnée trouvée pour ce marché.</Alert></Container>;
    }

    const { marche, lots, total_marche } = data;

    const formatNumber = (num) => num ? num.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0,00';

    return (
        <Container fluid className="mt-4">
            <Card className="mb-4">
                <Card.Header>
                    <h4>Détail du Marché : {marche.reference}</h4>
                </Card.Header>
                <Card.Body>
                    <Row>
                        <Col md={6}><strong>Objet:</strong> {marche.objet}</Col>
                        <Col md={3}><strong>Date:</strong> {new Date(marche.date_doc).toLocaleDateString()}</Col>
                        <Col md={3}><strong>Expiration:</strong> {new Date(marche.date_expiration).toLocaleDateString()}</Col>
                    </Row>
                </Card.Body>
            </Card>

            {lots.map(lot => (
                <Card key={lot.id_lot} className="mb-4">
                    <Card.Header className="d-flex justify-content-between">
                        <h5>Lot: {lot.nom_lot} <Badge bg="info">{lot.ref_lot}</Badge></h5>
                        <strong>Montant Lot : {formatNumber(lot.total_lot)} DZD</strong>
                    </Card.Header>
                    <Card.Body>
                        {lot.articles.map(article => (
                            <div key={article.codart} className="mb-4 p-3 border rounded">
                                <h6>
                                    Article: {article.designation} ({article.codart})
                                </h6>
                                <p className="text-muted">
                                    Qté Globale: <strong>{article.qte_globale.toLocaleString()}</strong> |
                                    Prix Unitaire: <strong>{formatNumber(article.prix_unitaire)} DZD</strong> |
                                    Montant Total Article: <strong>{formatNumber(article.montant_article_lot)} DZD</strong>
                                </p>

                                <h6 className="mt-3">Répartition par Bénéficiaire</h6>
                                <Table striped bordered hover responsive size="sm">
                                    <thead className="table-light">
                                        <tr>
                                            <th>Bénéficiaire</th>
                                            <th className="text-end">Quantité Affectée</th>
                                            <th className="text-end">Montant</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {article.repartition.map((r, idx) => (
                                            <tr key={idx}>
                                                <td>{r.beneficiaire}</td>
                                                <td className="text-end">{r.qte.toLocaleString()}</td>
                                                <td className="text-end">{formatNumber(r.montant)} DZD</td>
                                            </tr>
                                        ))}
                                        <tr className="table-group-divider">
                                            <td><strong>Total Réparti</strong></td>
                                            <td className="text-end"><strong>{article.repartition.reduce((sum, r) => sum + r.qte, 0).toLocaleString()}</strong></td>
                                            <td className="text-end"><strong>{formatNumber(article.repartition.reduce((sum, r) => sum + r.montant, 0))} DZD</strong></td>
                                        </tr>
                                    </tbody>
                                </Table>
                            </div>
                        ))}
                    </Card.Body>
                </Card>
            ))}

            <Alert variant="success" className="text-center">
                <h3>Montant Global du Marché : {formatNumber(total_marche)} DZD</h3>
            </Alert>
        </Container>
    );
};

export default MarcheDetailPage;