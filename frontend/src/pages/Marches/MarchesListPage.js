import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Table, Button, Modal, Form, Badge, Alert, Spinner } from 'react-bootstrap';
import marcheService from '../../api/marche.service';
import axiosInstance from '../../api/axiosConfig';
import CustomSelect from '../../components/CustomSelect';

const MarchesListPage = () => {
  const [marches, setMarches] = useState([]);
  const [fournisseurs, setFournisseurs] = useState([]);
  const [familles, setFamilles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [famillesLoading, setFamillesLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters
  const [filters, setFilters] = useState({
    search: '',
    fournisseur: '',
    codfam: ''
  });

  // Form data
  const [formData, setFormData] = useState({
    reference: '',
    objet: '',
    codfour: '',
    codfam: '',
    montant: ''
  });

  useEffect(() => {
    fetchMarches();
    fetchFournisseurs();
    fetchFamilles();
  }, []);

  useEffect(() => {
    filterMarches();
  }, [filters]);

  const fetchMarches = async () => {
    try {
      setLoading(true);
      const response = await marcheService.getMarches({});
      setMarches(response.data.marches || response.data);
    } catch (err) {
      console.error('Erreur récupération marchés:', err);
      setError('Erreur lors de la récupération des marchés');
    } finally {
      setLoading(false);
    }
  };

  const fetchFournisseurs = async () => {
    try {
      const response = await axiosInstance.get('/api/fournisseurs');
      setFournisseurs(response.data);
    } catch (err) {
      console.error('Erreur récupération fournisseurs:', err);
    }
  };

  const fetchFamilles = async () => {
    try {
      setFamillesLoading(true);
      const response = await axiosInstance.get('/api/familles');
      setFamilles(response.data);
    } catch (err) {
      console.error('Erreur récupération familles:', err);
    } finally {
      setFamillesLoading(false);
    }
  };

  // Client-side filtering
  const filterMarches = () => {
    // In a real app, this would be server-side
    // For now, we refetch on filter change
    fetchMarches();
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCreateMarche = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      await marcheService.createMarche(formData);
      setSuccess('Marché créé avec succès!');
      setShowCreateModal(false);
      setFormData({
        reference: '',
        objet: '',
        codfour: '',
        codfam: '',
        montant: ''
      });
      fetchMarches();
    } catch (err) {
      console.error('Erreur création marché:', err);
      setError(err.response?.data?.error || 'Erreur lors de la création du marché');
    }
  };

  // Filter displayed marches
  const getFilteredMarches = () => {
    return marches.filter(marche => {
      // Search filter
      if (filters.search) {
        const search = filters.search.toLowerCase();
        const matchRef = marche.reference?.toLowerCase().includes(search);
        const matchObj = marche.objet?.toLowerCase().includes(search);
        if (!matchRef && !matchObj) return false;
      }

      // Fournisseur filter
      if (filters.fournisseur && marche.codfour !== parseInt(filters.fournisseur)) {
        return false;
      }

      // Famille filter
      if (filters.codfam && marche.codfam !== parseInt(filters.codfam)) {
        return false;
      }

      return true;
    });
  };

  const filteredMarches = getFilteredMarches();

  return (
    <Container fluid className="py-4">
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center">
            <h2>📋 Marchés et BCM</h2>
            <Button variant="success" onClick={() => setShowCreateModal(true)}>
              ➕ Créer Marché
            </Button>
          </div>
        </Col>
      </Row>

      {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

      {/* Filtres de recherche avancés */}
      <Row className="mb-4">
        <Col md={4}>
          <Form.Control
            type="search"
            placeholder="🔍 Rechercher par référence ou objet..."
            name="search"
            value={filters.search}
            onChange={handleFilterChange}
          />
        </Col>
        <Col md={4}>
          <CustomSelect
            name="codfam"
            value={filters.codfam}
            onChange={handleFilterChange}
            options={familles}
            loading={famillesLoading}
            placeholder="📦 Toutes les familles"
            showCount={true}
          />
        </Col>
        <Col md={4}>
          <CustomSelect
            name="fournisseur"
            value={filters.fournisseur}
            onChange={handleFilterChange}
            options={fournisseurs}
            placeholder="👤 Tous les fournisseurs"
          />
        </Col>
      </Row>

      {/* Table */}
      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" />
          <p className="mt-2">Chargement...</p>
        </div>
      ) : (
        <Table striped hover responsive>
          <thead>
            <tr>
              <th>ID</th>
              <th>Référence</th>
              <th>Objet</th>
              <th>Fournisseur</th>
              <th>Famille</th>
              <th>Montant</th>
            </tr>
          </thead>
          <tbody>
            {filteredMarches.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center py-4">
                  {marches.length === 0 ? 'Aucun marché trouvé' : 'Aucun marché ne correspond aux filtres'}
                </td>
              </tr>
            ) : (
              filteredMarches.map(marche => {
                const fournisseur = fournisseurs.find(f => f.codfour === marche.codfour);
                const famille = familles.find(f => f.codfam === marche.codfam);
                return (
                  <tr key={marche.id_marche}>
                    <td><Badge bg="primary">{marche.id_marche}</Badge></td>
                    <td><strong>{marche.reference}</strong></td>
                    <td>{marche.objet}</td>
                    <td>{fournisseur?.designation || 'N/A'}</td>
                    <td>{famille?.famille || 'N/A'}</td>
                    <td>{marche.montant ? `${parseFloat(marche.montant).toFixed(2)} TND` : '-'}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </Table>
      )}

      {/* Afficher le nombre de résultats */}
      {!loading && (
        <div className="text-muted small">
          {filteredMarches.length} marché(s) affiché(s) sur {marches.length} au total
        </div>
      )}

      {/* Modal Création Marché */}
      <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>➕ Créer un Nouveau Marché</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleCreateMarche}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Référence *</Form.Label>
              <Form.Control
                type="text"
                name="reference"
                value={formData.reference}
                onChange={handleFormChange}
                placeholder="Ex: 1551/2025"
                required
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Objet *</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="objet"
                value={formData.objet}
                onChange={handleFormChange}
                placeholder="Description de l'objet du marché..."
                required
              />
            </Form.Group>

            <CustomSelect
              label="Famille d'Articles"
              name="codfam"
              value={formData.codfam}
              onChange={handleFormChange}
              options={familles}
              loading={famillesLoading}
              placeholder="Sélectionner une famille"
              required={true}
              showCount={true}
            />

            <CustomSelect
              label="Fournisseur"
              name="codfour"
              value={formData.codfour}
              onChange={handleFormChange}
              options={fournisseurs}
              placeholder="Sélectionner un fournisseur"
            />

            <Form.Group className="mb-3">
              <Form.Label>Montant (TND)</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                name="montant"
                value={formData.montant}
                onChange={handleFormChange}
                placeholder="0.00"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
              Annuler
            </Button>
            <Button variant="success" type="submit">
              💾 Créer le Marché
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default MarchesListPage;