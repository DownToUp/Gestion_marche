import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Table, Spinner, Alert, Card, Button, Nav, Tab } from 'react-bootstrap';
import reportingService from '../../api/reporting.service';
import PowerBIEmbed from '../../components/PowerBIEmbed';
import PowerBIService from '../../api/powerbi.service';
import { MarketStatusChart, SupplierAmountChart, ProgressChart, FamilyChart } from '../../components/charts';

const ReportingPage = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('table');

    useEffect(() => {
        const fetchData = async () => {
            try {
                const result = await reportingService.getReporting();
                setData(result);
            } catch (err) {
                setError('Erreur lors du chargement du reporting');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // Power BI Configuration
    const powerBIConfig = PowerBIService.getConfig();

    const DashboardCards = () => (
        <Row className="mb-4">
            <Col md={3}>
                <Card className="text-center" style={{ border: '2px solid #007bff' }}>
                    <Card.Body>
                        <Card.Title style={{ color: '#007bff' }}>📊 Total Marchés</Card.Title>
                        <h2>{data.length}</h2>
                    </Card.Body>
                </Card>
            </Col>
            <Col md={3}>
                <Card className="text-center" style={{ border: '2px solid #28a745' }}>
                    <Card.Body>
                        <Card.Title style={{ color: '#28a745' }}>💰 Montant Total</Card.Title>
                        <h2>{data.reduce((sum, item) => sum + (parseFloat(item.montant) || 0), 0).toFixed(2)} TND</h2>
                    </Card.Body>
                </Card>
            </Col>
            <Col md={3}>
                <Card className="text-center" style={{ border: '2px solid #ffc107' }}>
                    <Card.Body>
                        <Card.Title style={{ color: '#ffc107' }}>📦 Articles Totaux</Card.Title>
                        <h2>{data.reduce((sum, item) => sum + (parseInt(item.nb_articles) || 0), 0)}</h2>
                    </Card.Body>
                </Card>
            </Col>
            <Col md={3}>
                <Card className="text-center" style={{ border: '2px solid #dc3545' }}>
                    <Card.Body>
                        <Card.Title style={{ color: '#dc3545' }}>📈 Avancement Moyen</Card.Title>
                        <h2>{data.length > 0 ? (data.reduce((sum, item) => sum + (parseFloat(item.pourcentage_avancement) || 0), 0) / data.length).toFixed(1) : 0}%</h2>
                    </Card.Body>
                </Card>
            </Col>
        </Row>
    );

    if (loading) return (
        <Container className="text-center py-5">
            <Spinner animation="border" size="lg" style={{ color: '#007bff' }} />
            <p className="mt-3">Chargement des rapports...</p>
        </Container>
    );

    if (error) return (
        <Container className="py-4">
            <Alert variant="danger">
                <Alert.Heading>Erreur de chargement</Alert.Heading>
                <p>{error}</p>
                <Button variant="outline-danger" onClick={() => window.location.reload()}>
                    Réessayer
                </Button>
            </Alert>
        </Container>
    );

    return (
        <Container fluid className="py-4">
            <Row className="mb-4">
                <Col>
                    <h2 style={{ color: '#007bff', fontWeight: 'bold' }}>📊 Centre de Rapports & Analyses</h2>
                    <p className="text-muted">Tableaux de bord interactifs et rapports détaillés</p>
                </Col>
            </Row>

            <DashboardCards />

            <Card>
                <Card.Header>
                    <Nav variant="tabs" activeKey={activeTab} onSelect={(k) => setActiveTab(k)}>
                        <Nav.Item>
                            <Nav.Link eventKey="table" style={{ fontWeight: 'bold' }}>
                                📋 Données Détaillées
                            </Nav.Link>
                        </Nav.Item>
                        <Nav.Item>
                            <Nav.Link eventKey="powerbi" style={{ fontWeight: 'bold' }}>
                                📊 Power BI Dashboard
                            </Nav.Link>
                        </Nav.Item>
                        <Nav.Item>
                            <Nav.Link eventKey="charts" style={{ fontWeight: 'bold' }}>
                                📈 Graphiques & Diagrammes
                            </Nav.Link>
                        </Nav.Item>
                    </Nav>
                </Card.Header>
                <Card.Body>
                    {activeTab === 'table' && (
                        <div>
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <h5>Rapports Détaillés des Marchés</h5>
                                <Button variant="outline-primary" size="sm">
                                    📥 Exporter Excel
                                </Button>
                            </div>
                            <Table striped bordered hover responsive style={{ fontSize: '14px' }}>
                                <thead style={{ backgroundColor: '#f8f9fa' }}>
                                    <tr>
                                        <th>ID Marché</th>
                                        <th>Référence</th>
                                        <th>Objet</th>
                                        <th>Montant</th>
                                        <th>Fournisseur</th>
                                        <th># Articles</th>
                                        <th>Qté Totale</th>
                                        <th>Qté Commandée</th>
                                        <th>% Avancement</th>
                                        <th>État</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.map((row) => (
                                        <tr key={row.id_marche}>
                                            <td><strong>{row.id_marche}</strong></td>
                                            <td>{row.reference}</td>
                                            <td>{row.objet}</td>
                                            <td><strong>{row.montant} TND</strong></td>
                                            <td>{row.fournisseur_nom}</td>
                                            <td className="text-center">{row.nb_articles}</td>
                                            <td className="text-center">{row.qte_totale}</td>
                                            <td className="text-center">{row.qte_commandee}</td>
                                            <td className="text-center">
                                                <span className={`badge ${row.pourcentage_avancement >= 80 ? 'bg-success' : row.pourcentage_avancement >= 50 ? 'bg-warning' : 'bg-danger'}`}>
                                                    {row.pourcentage_avancement}%
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`badge ${row.etat === 'en_cours' ? 'bg-primary' : row.etat === 'termine' ? 'bg-success' : 'bg-secondary'}`}>
                                                    {row.etat}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>
                    )}

                    {activeTab === 'powerbi' && (
                        <div>
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <div>
                                    <h5>📊 Tableaux de Bord Power BI</h5>
                                    <p className="text-muted small">Analyses interactives et rapports dynamiques</p>
                                </div>
                                <Button variant="outline-primary" size="sm">
                                    ⚙️ Configurer Power BI
                                </Button>
                            </div>

                            <PowerBIEmbed
                                reportId={powerBIConfig.reportId}
                                groupId={powerBIConfig.groupId}
                                height="700px"
                            />

                            <Alert variant="info" className="mt-3">
                                <strong>💡 Conseil :</strong> Utilisez les filtres Power BI pour explorer vos données par période, fournisseur, ou famille d'articles.
                            </Alert>
                        </div>
                    )}

                    {activeTab === 'charts' && (
                        <div>
                            <div className="d-flex justify-content-between align-items-center mb-4">
                                <div>
                                    <h5>📊 Graphiques Interactifs & Analyses Visuelles</h5>
                                    <p className="text-muted">Visualisations claires et interactives de vos données marchés</p>
                                </div>
                                <Button variant="outline-primary" size="sm">
                                    🔄 Actualiser les Données
                                </Button>
                            </div>

                            <Row className="mb-4">
                                <Col lg={6}>
                                    <Card className="h-100">
                                        <Card.Header>
                                            <Card.Title className="mb-0" style={{ fontSize: '14px', fontWeight: 'bold' }}>
                                                📊 Répartition par Statut des Marchés
                                            </Card.Title>
                                        </Card.Header>
                                        <Card.Body>
                                            <MarketStatusChart data={data} />
                                        </Card.Body>
                                    </Card>
                                </Col>
                                <Col lg={6}>
                                    <Card className="h-100">
                                        <Card.Header>
                                            <Card.Title className="mb-0" style={{ fontSize: '14px', fontWeight: 'bold' }}>
                                                🏷️ Distribution par Famille d'Articles
                                            </Card.Title>
                                        </Card.Header>
                                        <Card.Body>
                                            <FamilyChart data={data} />
                                        </Card.Body>
                                    </Card>
                                </Col>
                            </Row>

                            <Row className="mb-4">
                                <Col lg={12}>
                                    <Card>
                                        <Card.Header>
                                            <Card.Title className="mb-0" style={{ fontSize: '14px', fontWeight: 'bold' }}>
                                                💰 Montants et Volumes par Fournisseur
                                            </Card.Title>
                                        </Card.Header>
                                        <Card.Body>
                                            <SupplierAmountChart data={data} />
                                        </Card.Body>
                                    </Card>
                                </Col>
                            </Row>

                            <Row className="mb-4">
                                <Col lg={12}>
                                    <Card>
                                        <Card.Header>
                                            <Card.Title className="mb-0" style={{ fontSize: '14px', fontWeight: 'bold' }}>
                                                📈 Analyse des Pourcentages d'Avancement
                                            </Card.Title>
                                        </Card.Header>
                                        <Card.Body>
                                            <ProgressChart data={data} />
                                        </Card.Body>
                                    </Card>
                                </Col>
                            </Row>

                            <Alert variant="info">
                                <strong>💡 Fonctionnalités Interactives :</strong>
                                <ul className="mb-0 mt-2">
                                    <li>Survolez les éléments pour voir les détails</li>
                                    <li>Cliquez sur la légende pour masquer/afficher des séries</li>
                                    <li>Les graphiques s'adaptent automatiquement aux données</li>
                                    <li>Utilisez le zoom et le panoramique sur les graphiques linéaires</li>
                                </ul>
                            </Alert>
                        </div>
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
};

export default ReportingPage;
