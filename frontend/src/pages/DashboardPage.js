import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Table, Alert, Badge } from 'react-bootstrap';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import dashboardService from '../api/dashboard.service';

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      console.log('🔍 Fetching dashboard stats...');
      const response = await dashboardService.getDashboardStats();
      console.log('✅ Dashboard response:', response.data);
      setStats(response.data);
      setLoading(false);
    } catch (err) {
      console.error('❌ Dashboard error:', err);
      console.error('Error response:', err.response?.data);
      setError('Erreur lors du chargement des statistiques: ' + (err.response?.data?.error || err.message));
      setLoading(false);
    }
  };


  if (loading) return <div className="text-center mt-5"><h3>Chargement...</h3></div>;
  if (error) return <Alert variant="danger" className="mt-4">{error}</Alert>;
  if (!stats) return <Alert variant="warning" className="mt-4">Aucune donnée disponible</Alert>;

  console.log('📊 Rendering dashboard with stats:', stats);

  // Couleurs pour les graphiques
  const COLORS = {
    'Non démarré': '#6c757d',
    'En cours': '#ffc107',
    'Terminé': '#28a745'
  };

  const getEtatBadge = (etat) => {
    const variants = {
      'Non démarré': 'secondary',
      'En cours': 'warning',
      'Terminé': 'success'
    };
    return <Badge bg={variants[etat]}>{etat}</Badge>;
  };

  return (
    <Container fluid className="mt-4">
      <h2 className="mb-4">📊 Tableau de Bord - Marchés & BCM</h2>

      {/* KPIs Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="text-center shadow-sm">
            <Card.Body>
              <h6 className="text-muted">Nombre de Marchés</h6>
              <h2 className="text-primary">{stats.totalMarches}</h2>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center shadow-sm">
            <Card.Body>
              <h6 className="text-muted">Commandes Passées</h6>
              <h2 className="text-info">{stats.totalCommandes}</h2>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center shadow-sm">
            <Card.Body>
              <h6 className="text-muted">Montant Total</h6>
              <h2 className="text-success">{stats.montantTotal.toLocaleString()} €</h2>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center shadow-sm">
            <Card.Body>
              <h6 className="text-muted">Taux Moyen</h6>
              <h2 className="text-warning">
                {stats.marches.length > 0
                  ? Math.round(stats.marches.reduce((acc, m) => acc + parseFloat(m.pourcentage_avancement), 0) / stats.marches.length)
                  : 0}%
              </h2>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Charts Row */}
      <Row className="mb-4">
        <Col md={6}>
          <Card className="shadow-sm">
            <Card.Header>
              <strong>Répartition par État</strong>
            </Card.Header>
            <Card.Body>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={stats.repartitionEtat}
                    dataKey="nombre"
                    nameKey="etat"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={(entry) => `${entry.etat}: ${entry.nombre}`}
                  >
                    {stats.repartitionEtat.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[entry.etat]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Card.Body>
          </Card>
        </Col>

        <Col md={6}>
          <Card className="shadow-sm">
            <Card.Header>
              <strong>Avancement des Marchés (Top 10)</strong>
            </Card.Header>
            <Card.Body>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stats.marches.slice(0, 10)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="reference" angle={-45} textAnchor="end" height={80} />
                  <YAxis label={{ value: '%', angle: -90, position: 'insideLeft' }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="pourcentage_avancement" fill="#0d6efd" name="Avancement %" />
                </BarChart>
              </ResponsiveContainer>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Detailed Table */}
      <Row>
        <Col>
          <Card className="shadow-sm">
            <Card.Header>
              <strong>Détail des Marchés</strong>
            </Card.Header>
            <Card.Body>
              <Table striped bordered hover responsive>
                <thead>
                  <tr>
                    <th>Référence</th>
                    <th>Objet</th>
                    <th>Fournisseur</th>
                    <th>Articles</th>
                    <th>Qté Totale</th>
                    <th>Qté Commandée</th>
                    <th>Avancement</th>
                    <th>État</th>
                    <th>Montant (€)</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.marches.map((marche) => (
                    <tr key={marche.id_marche}>
                      <td><strong>{marche.reference}</strong></td>
                      <td>{marche.objet}</td>
                      <td>{marche.fournisseur_nom || 'N/A'}</td>
                      <td className="text-center">{marche.nb_articles}</td>
                      <td className="text-end">{parseFloat(marche.qte_totale).toLocaleString()}</td>
                      <td className="text-end">{parseFloat(marche.qte_commandee).toLocaleString()}</td>
                      <td className="text-center">
                        <strong>{marche.pourcentage_avancement}%</strong>
                      </td>
                      <td className="text-center">{getEtatBadge(marche.etat)}</td>
                      <td className="text-end">{parseFloat(marche.montant || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default DashboardPage;
