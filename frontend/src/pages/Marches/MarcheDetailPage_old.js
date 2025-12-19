import React, { useState, useEffect } from 'react';
import { Container, Card, Row, Col, Button, Badge, Table, Modal, Form, Spinner, Alert, Tabs, Tab } from 'react-bootstrap';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useParams, useNavigate } from 'react-router-dom';
import * as marcheService from '../../services/marche.service';
import * as beneficiaireService from '../../services/beneficiaire.service';

const MarcheDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // États
  const [marche, setMarche] = useState(null);
  const [articles, setArticles] = useState([]);
  const [avenants, setAvenants] = useState([]);
  const [reportData, setReportData] = useState({ articlesReport: [], pvs: [] });
  const [beneficiaires, setBeneficiaires] = useState([]);
  const [availableArticles, setAvailableArticles] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('details');

  // Modals
  const [showArticleModal, setShowArticleModal] = useState(false);
  const [showAvenantModal, setShowAvenantModal] = useState(false);

  // Form data
  const [articleForm, setArticleForm] = useState({ codart: '', qte_demandee: '', prix_unitaire: '', codbeni: '' });
  const [avenantForm, setAvenantForm] = useState({
    reference: '', objet: '', montant: '', observation: ''
  });


  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchMarcheData();
    fetchBeneficiaires();
  }, [id]);

  const fetchMarcheData = async () => {
    try {
      setLoading(true);
      const [marcheRes, articlesRes, avenantsRes, reportRes] = await Promise.all([
        marcheService.getMarcheById(id),
        marcheService.getMarcheArticles(id),
        marcheService.getAvenantsForMarche(id),
        marcheService.getMarcheReportData(id) // Appel pour les données du rapport
      ]);

      setMarche(marcheRes.data);
      setArticles(articlesRes.data.articles);
      setAvenants(avenantsRes.data);
      setReportData(reportRes.data);
      fetchAvailableArticles();
    } catch (err) {
      setError('Erreur lors du chargement du marché');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBeneficiaires = async () => {
    try {
      const res = await beneficiaireService.getAllBeneficiaires();
      setBeneficiaires(res.data.beneficiaires || res.data);
    } catch (err) {
      console.error('Erreur chargement bénéficiaires:', err);
    }
  };

  const fetchAvailableArticles = async () => {
    try {
      const res = await marcheService.getAvailableArticlesForMarche(id);
      setAvailableArticles(res.data);
    } catch (err) {
      console.error('Erreur chargement articles disponibles:', err);
    }
  };

  // === GESTION ARTICLES ===

  const handleAddArticle = async (e) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      await marcheService.addArticleToMarche(id, articleForm);
      await fetchMarcheData(); // Refetch everything
      setShowArticleModal(false);
      setArticleForm({ codart: '', qte_demandee: '', prix_unitaire: '', codbeni: '' });
    } catch (err) {
      alert(err.response?.data?.error || 'Erreur lors de l\'ajout de l\'article');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteArticle = async (idDetail, designation) => {
    if (!window.confirm(`Retirer l'article "${designation}" ?`)) return;

    try {
      await marcheService.deleteArticleFromMarche(id, idDetail);
      await fetchMarcheData();
    } catch (err) {
      alert('Erreur lors de la suppression');
    }
  };

  const handleCreateAvenant = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await marcheService.createAvenant({ ...avenantForm, id_marche: id });
      await fetchMarcheData(); // Recharger les données
      setShowAvenantModal(false);
      setAvenantForm({ reference: '', objet: '', montant: '', observation: '' });
    } catch (err) {
      alert(err.response?.data?.error || 'Erreur lors de la création de l\'avenant');
    } finally {
      setSubmitting(false);
    }
  };

  // === CALCULS ===

  const calculateMontantTotal = () => {
    return articles.reduce((sum, art) => sum + (parseFloat(art.qte_demandee) * parseFloat(art.prix_unitaire)), 0);
  };

  if (loading) {
    return (
      <Container className="mt-4 text-center">
        <Spinner animation="border" />
      </Container>
    );
  }

  if (!marche) {
    return (
      <Container className="mt-4">
        <Alert variant="danger">Marché non trouvé</Alert>
      </Container>
    );
  }

  return (
    <Container fluid className="mt-4">
      {/* Header - Informations Marché */}
      <Card className="mb-3">
        <Card.Header className="d-flex justify-content-between align-items-center">
          <h4 className="mb-0">
            <i className="bi bi-file-earmark-text me-2"></i>
            Marché {marche.reference}
          </h4>
          <Button variant="outline-secondary" size="sm" onClick={() => navigate('/marches')}>
            <i className="bi bi-arrow-left me-2"></i>
            Retour à la liste
          </Button>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}>
              <p><strong>Objet :</strong> {marche.objet}</p>
              <p><strong>Famille :</strong> {marche.famille_nom ? `${marche.codfam} - ${marche.famille_nom}` : marche.codfam}</p>
            </Col>
            <Col md={6}>
              <p><strong>Fournisseur :</strong> {marche.fournisseur_nom || marche.codfour}</p>
              <p><strong>Date :</strong> {marche.date_marche ? new Date(marche.date_marche).toLocaleDateString() : '-'}</p>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k)} className="mb-3">
        <Tab eventKey="details" title={<span><i className="bi bi-list-ul me-2"></i>Détails des Articles</span>}>
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">
                <i className="bi bi-box-seam me-2"></i>
                Articles du Marché
              </h5>
              <div>
                <Button variant="primary" size="sm" onClick={() => setShowArticleModal(true)}>
                  <i className="bi bi-plus-circle me-2"></i>
                  Ajouter Article
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              {articles.length === 0 ? (
                <Alert variant="info">Aucun article dans ce marché</Alert>
              ) : (
                <Table striped bordered hover responsive>
                  <thead>
                    <tr>
                      <th>Article</th>
                      <th>Bénéficiaire</th>
                      <th>Qté Demandée</th>
                      <th>Qté Reçue</th>
                      <th>PU (TND)</th>
                      <th>Montant (TND)</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {articles.map(article => (
                      <tr key={article.id_marche_detail}>
                        <td>{article.codart} - {article.article_designation}</td>
                        <td>{article.nom_beneficiaire}</td>
                        <td>{article.qte_demandee}</td>
                        <td>{article.qte_recue}</td>
                        <td>{parseFloat(article.prix_unitaire).toFixed(3)}</td>
                        <td>{(parseFloat(article.qte_demandee) * parseFloat(article.prix_unitaire)).toFixed(3)}</td>
                        <td>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={() => handleDeleteArticle(article.id_marche_detail, article.article_designation)}
                          >
                            <i className="bi bi-trash"></i>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}

              {articles.length > 0 && (
                <div className="mt-3 text-end">
                  <h5>
                    <Badge bg="dark">
                      Montant Total Marché: {calculateMontantTotal().toFixed(3)} TND
                    </Badge>
                  </h5>
                </div>
              )}
            </Card.Body>
          </Card>
        </Tab>
        <Tab eventKey="avenants" title={<span><i className="bi bi-file-earmark-plus me-2"></i>Avenants <Badge pill bg="secondary">{avenants.length}</Badge></span>}>
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">
                <i className="bi bi-journal-plus me-2"></i>
                Avenants du Marché
              </h5>
              <div>
                <Button variant="success" size="sm" onClick={() => setShowAvenantModal(true)}>
                  <i className="bi bi-plus-circle me-2"></i>
                  Nouvel Avenant
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              {avenants.length === 0 ? (
                <Alert variant="info">Aucun avenant pour ce marché.</Alert>
              ) : (
                <Table striped bordered hover responsive>
                  <thead>
                    <tr>
                      <th>Référence</th>
                      <th>Objet</th>
                      <th>Date Demande</th>
                      <th>État</th>
                      <th>Montant</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {avenants.map(avenant => (
                      <tr key={avenant.id_avenant}>
                        <td><strong>{avenant.reference}</strong></td>
                        <td>{avenant.objet}</td>
                        <td>{new Date(avenant.date_demande).toLocaleDateString()}</td>
                        <td><Badge bg={avenant.etat === 'accepte' ? 'success' : (avenant.etat === 'refuse' ? 'danger' : 'warning')}>{avenant.etat}</Badge></td>
                        <td className="text-end">{avenant.montant ? `${parseFloat(avenant.montant).toFixed(3)} TND` : '-'}</td>
                        <td>
                          {/* Boutons pour voir détails, valider, etc. */}
                          <Button variant="outline-info" size="sm"><i className="bi bi-eye"></i></Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Tab>
        <Tab eventKey="rapports" title={<span><i className="bi bi-graph-up me-2"></i>Rapports</span>}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Rapport d'Exécution du Marché</h5>
            </Card.Header>
            <Card.Body>
              {reportData.articlesReport.length > 0 && (
                <>
                  <h6>Visualisation de l'Avancement par Article</h6>
                  <div style={{ height: 300 }} className="mb-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={reportData.articlesReport.map(item => ({
                          name: articles.find(a => a.codart === item.codart)?.article_designation || `Art. ${item.codart}`,
                          "Qté Commandée": parseFloat(item.total_qte_demandee),
                          "Qté Reçue": item.total_qte_recue,
                        }))}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" fontSize={12} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="Qté Commandée" fill="#8884d8" />
                        <Bar dataKey="Qté Reçue" fill="#82ca9d" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </>
              )}
              <h6>Rapport Quantitatif et Monétaire par Article</h6>
              {reportData.articlesReport.length === 0 ? (
                <Alert variant="info">Aucune donnée de rapport disponible pour les articles.</Alert>
              ) : (
                <Table striped bordered hover responsive>
                  <thead>
                    <tr>
                      <th>Article</th>
                      <th className="text-center">Qté Commandée</th>
                      <th className="text-center">Qté Reçue</th>
                      <th className="text-center">Écart</th>
                      <th className="text-end">Valeur Commandée (TND)</th>
                      <th className="text-end">Valeur Reçue (TND)</th>
                      <th className="text-center">Taux de Réalisation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.articlesReport.map(item => (
                      <tr key={item.codart}>
                        <td>{item.codart} - {articles.find(a => a.codart === item.codart)?.article_designation || 'N/A'}</td>
                        <td className="text-center">{parseFloat(item.total_qte_demandee).toFixed(2)}</td>
                        <td className="text-center">{item.total_qte_recue.toFixed(2)}</td>
                        <td className="text-center">{item.ecart_qte.toFixed(2)}</td>
                        <td className="text-end">{parseFloat(item.total_valeur_demandee).toFixed(3)}</td>
                        <td className="text-end">{item.total_valeur_recue.toFixed(3)}</td>
                        <td className="text-center">
                          <Badge bg={item.taux_realisation >= 100 ? 'success' : 'primary'}>
                            {item.taux_realisation.toFixed(2)} %
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}

              <h6 className="mt-4">Historique des Procès-Verbaux (PV) de Réception</h6>
              {reportData.pvs.length === 0 ? (
                <Alert variant="info">Aucun PV de réception enregistré pour ce marché.</Alert>
              ) : (
                <Table striped bordered hover responsive size="sm">
                  <thead>
                    <tr><th>N° PV</th><th>Date</th><th className="text-end">Montant (TND)</th><th>Observation</th></tr>
                  </thead>
                  <tbody>
                    {reportData.pvs.map(pv => (
                      <tr key={pv.id_pv}>
                        <td>{pv.num_pv}</td>
                        <td>{new Date(pv.date_pv).toLocaleDateString()}</td>
                        <td className="text-end">{parseFloat(pv.montant).toFixed(3)}</td>
                        <td>{pv.observation}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Tab>
      </Tabs>

      {/* Modal Ajouter Article */}
      <Modal show={showArticleModal} onHide={() => !submitting && setShowArticleModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Ajouter un Article au Marché</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleAddArticle}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Article *</Form.Label>
              <Form.Select
                value={articleForm.codart}
                onChange={(e) => setArticleForm({ ...articleForm, codart: e.target.value })}
                required
              >
                <option value="">-- Sélectionner un article --</option>
                {availableArticles.map(art => (
                  <option key={art.codart} value={art.codart}>{art.designation}</option>
                ))}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Bénéficiaire *</Form.Label>
              <Form.Select
                value={articleForm.codbeni}
                onChange={(e) => setArticleForm({ ...articleForm, codbeni: e.target.value })}
                required
              >
                <option value="">-- Sélectionner un bénéficiaire --</option>
                {beneficiaires.map(b => (
                  <option key={b.codbeni} value={b.codbeni}>{b.beneficiaire}</option>
                ))}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Quantité Demandée *</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                value={articleForm.qte_demandee}
                onChange={(e) => setArticleForm({ ...articleForm, qte_demandee: e.target.value })}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Prix Unitaire (TND) *</Form.Label>
              <Form.Control
                type="number"
                step="0.001"
                value={articleForm.prix_unitaire}
                onChange={(e) => setArticleForm({ ...articleForm, prix_unitaire: e.target.value })}
                required
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowArticleModal(false)} disabled={submitting}>
              Annuler
            </Button>
            <Button variant="primary" type="submit" disabled={submitting}>
              {submitting ? 'Ajout...' : 'Ajouter'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Modal Créer Avenant */}
      <Modal show={showAvenantModal} onHide={() => !submitting && setShowAvenantModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Créer un Nouvel Avenant</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleCreateAvenant}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Référence Avenant *</Form.Label>
              <Form.Control
                type="text"
                value={avenantForm.reference}
                onChange={(e) => setAvenantForm({ ...avenantForm, reference: e.target.value })}
                placeholder="Ex: A01/1551/2025"
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Objet de l'avenant *</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={avenantForm.objet}
                onChange={(e) => setAvenantForm({ ...avenantForm, objet: e.target.value })}
                placeholder="Description des modifications (ex: augmentation des quantités, changement de prix...)"
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Impact sur le Montant (TND)</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                value={avenantForm.montant}
                onChange={(e) => setAvenantForm({ ...avenantForm, montant: e.target.value })}
                placeholder="Ex: 5000.00 (positif) ou -1500.00 (négatif)"
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Observations / Justifications</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                value={avenantForm.observation}
                onChange={(e) => setAvenantForm({ ...avenantForm, observation: e.target.value })}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowAvenantModal(false)} disabled={submitting}>Annuler</Button>
            <Button variant="success" type="submit" disabled={submitting}>
              {submitting ? 'Création...' : 'Créer et soumettre'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default MarcheDetailPage;