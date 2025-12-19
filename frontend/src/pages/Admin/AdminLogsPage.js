import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Button, Form, Badge, Spinner } from 'react-bootstrap';
import adminService from '../../api/admin.service';

const AdminLogsPage = () => {
    const [logs, setLogs] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [filters, setFilters] = useState({
        start_date: '',
        end_date: '',
        user_id: '',
        action_type: '',
        page: 1,
        limit: 20
    });
    const [total, setTotal] = useState(0);

    // Load logs and stats
    useEffect(() => {
        fetchLogs();
        fetchStats();
    }, [filters]);

    const fetchLogs = async () => {
        try {
            setLoading(true);
            const response = await adminService.getLogs(filters);
            setLogs(response.data.logs);
            setTotal(response.data.total);
        } catch (error) {
            console.error('Error fetching logs:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await adminService.getStats();
            setStats(response.data);
        } catch (error) {
            console.error('Error fetching stats:', error);
        }
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value, page: 1 }));
    };

    const handleDownload = async () => {
        try {
            setDownloading(true);
            const response = await adminService.downloadLogs(filters);

            // Create download link
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `activity_logs_${Date.now()}.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error('Error downloading logs:', error);
            alert('Erreur lors du téléchargement des logs');
        } finally {
            setDownloading(false);
        }
    };

    const getActionBadge = (action) => {
        const variants = {
            login: 'primary',
            create: 'success',
            update: 'warning',
            delete: 'danger',
            view: 'info'
        };
        return <Badge bg={variants[action] || 'secondary'}>{action}</Badge>;
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleString('fr-FR');
    };

    const totalPages = Math.ceil(total / filters.limit);

    return (
        <Container fluid className="py-4">
            <h2 className="mb-4">📊 Logs d'Activité</h2>

            {/* Statistics Cards */}
            {stats && (
                <Row className="mb-4">
                    <Col md={3}>
                        <Card className="text-center">
                            <Card.Body>
                                <h5>Total Actions</h5>
                                <h2 className="text-primary">{stats.total_actions}</h2>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="text-center">
                            <Card.Body>
                                <h5>Connexions</h5>
                                <h2 className="text-success">{stats.total_logins}</h2>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="text-center">
                            <Card.Body>
                                <h5>Utilisateurs Actifs (24h)</h5>
                                <h2 className="text-info">{stats.active_users_24h}</h2>
                            </Card.Body>
                        </Card>
                    </Col>
                    <Col md={3}>
                        <Card className="text-center">
                            <Card.Body>
                                <h5>Pages</h5>
                                <h2 className="text-warning">{totalPages}</h2>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            )}

            {/* Filters */}
            <Card className="mb-4">
                <Card.Body>
                    <Row>
                        <Col md={3}>
                            <Form.Group>
                                <Form.Label>Date début</Form.Label>
                                <Form.Control
                                    type="date"
                                    name="start_date"
                                    value={filters.start_date}
                                    onChange={handleFilterChange}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={3}>
                            <Form.Group>
                                <Form.Label>Date fin</Form.Label>
                                <Form.Control
                                    type="date"
                                    name="end_date"
                                    value={filters.end_date}
                                    onChange={handleFilterChange}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={3}>
                            <Form.Group>
                                <Form.Label>Type d'action</Form.Label>
                                <Form.Select
                                    name="action_type"
                                    value={filters.action_type}
                                    onChange={handleFilterChange}
                                >
                                    <option value="">Tous</option>
                                    <option value="login">Connexion</option>
                                    <option value="create">Création</option>
                                    <option value="update">Modification</option>
                                    <option value="delete">Suppression</option>
                                    <option value="view">Consultation</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={3} className="d-flex align-items-end">
                            <Button
                                variant="success"
                                onClick={handleDownload}
                                disabled={downloading}
                                className="w-100"
                            >
                                {downloading ? (
                                    <>
                                        <Spinner animation="border" size="sm" className="me-2" />
                                        Téléchargement...
                                    </>
                                ) : (
                                    '📥 Télécharger CSV'
                                )}
                            </Button>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            {/* Logs Table */}
            <Card>
                <Card.Body>
                    {loading ? (
                        <div className="text-center py-5">
                            <Spinner animation="border" />
                            <p className="mt-2">Chargement des logs...</p>
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="text-center py-5">
                            <p className="text-muted">Aucun log trouvé</p>
                        </div>
                    ) : (
                        <>
                            <Table striped bordered hover responsive>
                                <thead>
                                    <tr>
                                        <th>Date/Heure</th>
                                        <th>Utilisateur</th>
                                        <th>Action</th>
                                        <th>Entité</th>
                                        <th>Détails</th>
                                        <th>IP</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.map(log => (
                                        <tr key={log.id}>
                                            <td>{formatDate(log.created_at)}</td>
                                            <td>{log.user_login || 'N/A'}</td>
                                            <td>{getActionBadge(log.action_type)}</td>
                                            <td>{log.entity_type || '-'}</td>
                                            <td>{log.details}</td>
                                            <td><small>{log.ip_address}</small></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>

                            {/* Pagination */}
                            <div className="d-flex justify-content-between align-items-center mt-3">
                                <div>
                                    Affichage {((filters.page - 1) * filters.limit) + 1} - {Math.min(filters.page * filters.limit, total)} sur {total}
                                </div>
                                <div>
                                    <Button
                                        variant="outline-primary"
                                        disabled={filters.page === 1}
                                        onClick={() => setFilters(prev => ({ ...prev, page: prev.page - 1 }))}
                                        className="me-2"
                                    >
                                        Précédent
                                    </Button>
                                    <span className="mx-2">Page {filters.page} / {totalPages}</span>
                                    <Button
                                        variant="outline-primary"
                                        disabled={filters.page >= totalPages}
                                        onClick={() => setFilters(prev => ({ ...prev, page: prev.page + 1 }))}
                                        className="ms-2"
                                    >
                                        Suivant
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
};

export default AdminLogsPage;
