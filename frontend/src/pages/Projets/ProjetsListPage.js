import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Table, Button, Modal, Form, Badge, Alert, Spinner } from 'react-bootstrap';
import { FaEdit, FaTrash, FaPlus } from 'react-icons/fa';
import * as projetService from '../../services/projet.service';
import beneficiaireService from '../../api/beneficiaire.service';

const ProjetsListPage = () => {
    const [projets, setProjets] = useState([]);
    const [beneficiaires, setBeneficiaires] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [currentProjet, setCurrentProjet] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Form data
    const [formData, setFormData] = useState({
        codproj: '',
        projet: '',
        codbeni: ''
    });

    useEffect(() => {
        fetchProjets();
        fetchBeneficiaires();
    }, []);

    const fetchProjets = async () => {
        try {
            setLoading(true);
            const response = await projetService.getAllProjets();
            setProjets(response.data);
        } catch (err) {
            console.error('Erreur récupération projets:', err);
            setError('Erreur lors de la récupération des projets');
        } finally {
            setLoading(false);
        }
    };

    const fetchBeneficiaires = async () => {
        try {
            const response = await beneficiaireService.getAllBeneficiaires();
            setBeneficiaires(response.data);
        } catch (err) {
            console.error('Erreur récupération bénéficiaires:', err);
        }
    };

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    const filteredProjets = projets.filter(p =>
        p.designation?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.code_projet?.toString().includes(searchTerm) ||
        p.beneficiaire_nom?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleAdd = () => {
        setCurrentProjet(null);
        setFormData({ codproj: '', projet: '', codbeni: '' });
        setShowModal(true);
    };

    const handleEdit = (projet) => {
        setCurrentProjet(projet);
        setFormData({
            codproj: projet.code_projet,
            projet: projet.designation,
            codbeni: projet.codbeni ? projet.codbeni.toString() : ''
        });
        setShowModal(true);
    };

    const handleDelete = (projet) => {
        setCurrentProjet(projet);
        setShowDeleteModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            if (currentProjet) {
                // Update
                await projetService.updateProjet(currentProjet.code_projet, formData);
                setSuccess('Projet modifié avec succès!');
            } else {
                // Create
                await projetService.createProjet(formData);
                setSuccess('Projet créé avec succès!');
            }
            setShowModal(false);
            fetchProjets();
        } catch (err) {
            console.error('Erreur sauvegarde projet:', err);
            setError(err.response?.data?.error || 'Erreur lors de la sauvegarde');
        }
    };

    const confirmDelete = async () => {
        try {
            await projetService.deleteProjet(currentProjet.code_projet);
            setSuccess('Projet supprimé avec succès!');
            setShowDeleteModal(false);
            fetchProjets();
        } catch (err) {
            console.error('Erreur suppression projet:', err);
            let errorMessage = err.response?.data?.details || err.response?.data?.error || 'Erreur lors de la suppression';

            if (errorMessage.includes('foreign key') || errorMessage.includes('clé étrangère')) {
                errorMessage = "🚫 Impossible de supprimer ce projet car il est lié à des commandes.";
            }

            setError(errorMessage);
            setShowDeleteModal(false);
        }
    };

    return (
        <Container fluid className="py-4">
            <Row className="mb-4">
                <Col md={8}>
                    <div className="d-flex align-items-center">
                        <h2 className="mb-0 me-4">🏗️ Gestion des Projets</h2>
                        <Form.Control
                            type="search"
                            placeholder="Rechercher un projet..."
                            className="w-50"
                            value={searchTerm}
                            onChange={handleSearch}
                        />
                    </div>
                </Col>
                <Col md={4} className="text-end">
                    <Button variant="primary" onClick={handleAdd} size="sm">
                        <FaPlus /> Ajouter
                    </Button>
                </Col>
            </Row>

            {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}
            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

            {/* Table */}
            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" />
                    <p className="mt-2">Chargement...</p>
                </div>
            ) : (
                <>
                    <Table striped hover responsive>
                        <thead>
                            <tr>
                                <th>Code Projet</th>
                                <th>Nom du Projet</th>
                                <th>Exécutée par</th>
                                <th className="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredProjets.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="text-center py-4">
                                        Aucun projet trouvé
                                    </td>
                                </tr>
                            ) : (
                                filteredProjets.map(projet => (
                                    <tr key={projet.code_projet}>
                                        <td><Badge bg="info">{projet.code_projet}</Badge></td>
                                        <td><strong>{projet.designation}</strong></td>
                                        <td>{projet.beneficiaire_nom || '-'}</td>
                                        <td className="text-center">
                                            <Button variant="warning" size="sm" className="me-2" onClick={() => handleEdit(projet)}>
                                                <FaEdit /> Modifier
                                            </Button>
                                            <Button variant="outline-danger" size="sm" onClick={() => handleDelete(projet)}>
                                                <FaTrash /> Supprimer
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </Table>
                    <div className="text-muted small">
                        {filteredProjets.length} projet(s) affiché(s)
                    </div>
                </>
            )}

            {/* Modal Créer/Modifier */}
            <Modal show={showModal} onHide={() => setShowModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>
                        {currentProjet ? '✏️ Modifier Projet' : '➕ Nouveau Projet'}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Code Projet *</Form.Label>
                            <Form.Control
                                type="text"
                                name="codproj"
                                value={formData.codproj}
                                onChange={handleFormChange}
                                placeholder="Ex: P001"
                                required
                                disabled={currentProjet !== null}
                            />
                            <Form.Text className="text-muted">
                                {currentProjet ? 'Le code ne peut pas être modifié' : 'Entrez un code unique'}
                            </Form.Text>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Nom du Projet *</Form.Label>
                            <Form.Control
                                type="text"
                                name="projet"
                                value={formData.projet}
                                onChange={handleFormChange}
                                placeholder="Ex: Construction École"
                                required
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Bénéficiaire</Form.Label>
                            <Form.Select
                                name="codbeni"
                                value={formData.codbeni}
                                onChange={handleFormChange}
                            >
                                <option value="">Sélectionner un bénéficiaire</option>
                                {beneficiaires.map(benef => (
                                    <option key={benef.codbeni} value={benef.codbeni}>
                                        {benef.beneficiaire}
                                    </option>
                                ))}
                            </Form.Select>
                            <Form.Text className="text-muted">
                                Optionnel - Bénéficiaire du projet
                            </Form.Text>
                        </Form.Group>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowModal(false)}>
                            Annuler
                        </Button>
                        <Button variant="primary" type="submit">
                            💾 Enregistrer
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>

            {/* Modal Confirmation Suppression */}
            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>⚠️ Confirmation</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    Êtes-vous sûr de vouloir supprimer le projet{' '}
                    <strong>{currentProjet?.projet}</strong> ?
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
                        Annuler
                    </Button>
                    <Button variant="danger" onClick={confirmDelete}>
                        Supprimer
                    </Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default ProjetsListPage;
