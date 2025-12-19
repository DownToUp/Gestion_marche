import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Table, Button, Modal, Form, Badge, Alert, Spinner } from 'react-bootstrap';
import { FaEdit, FaTrash, FaPlus } from 'react-icons/fa';
import * as uniteService from '../../services/unite.service';

const UnitesPage = () => {
    const [unites, setUnites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [currentUnite, setCurrentUnite] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Form data
    const [formData, setFormData] = useState({
        codunitee: '',
        designation: ''
    });

    useEffect(() => {
        fetchUnites();
    }, []);

    const fetchUnites = async () => {
        try {
            setLoading(true);
            const response = await uniteService.getAllUnites();
            setUnites(response.data);
        } catch (err) {
            console.error('Erreur récupération unités:', err);
            setError('Erreur lors de la récupération des unités');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    const filteredUnites = unites.filter(u =>
        u.designation.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.codunitee.toString().includes(searchTerm)
    );

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleAdd = () => {
        setCurrentUnite(null);
        setFormData({ codunitee: '', designation: '' });
        setShowModal(true);
    };

    const handleEdit = (unite) => {
        setCurrentUnite(unite);
        setFormData({
            codunitee: unite.codunitee,
            designation: unite.designation
        });
        setShowModal(true);
    };

    const handleDelete = (unite) => {
        setCurrentUnite(unite);
        setShowDeleteModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            if (currentUnite) {
                // Update
                await uniteService.updateUnite(currentUnite.codunitee, formData);
                setSuccess('Unité modifiée avec succès!');
            } else {
                // Create
                await uniteService.createUnite(formData);
                setSuccess('Unité créée avec succès!');
            }
            setShowModal(false);
            fetchUnites();
        } catch (err) {
            console.error('Erreur sauvegarde unité:', err);
            setError(err.response?.data?.error || 'Erreur lors de la sauvegarde');
        }
    };

    const confirmDelete = async () => {
        try {
            await uniteService.deleteUnite(currentUnite.codunitee);
            setSuccess('Unité supprimée avec succès!');
            setShowDeleteModal(false);
            fetchUnites();
        } catch (err) {
            console.error('Erreur suppression unité:', err);
            let errorMessage = err.response?.data?.details || err.response?.data?.error || 'Erreur lors de la suppression';

            if (errorMessage.includes('foreign key') || errorMessage.includes('clé étrangère')) {
                errorMessage = "🚫 Impossible de supprimer cette unité car elle est utilisée par des articles.";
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
                        <h2 className="mb-0 me-4">📏 Gestion des Unités</h2>
                        <Form.Control
                            type="search"
                            placeholder="Rechercher une unité..."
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
                                <th>Code Unité</th>
                                <th>Désignation</th>
                                <th className="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredUnites.length === 0 ? (
                                <tr>
                                    <td colSpan="3" className="text-center py-4">
                                        Aucune unité trouvée
                                    </td>
                                </tr>
                            ) : (
                                filteredUnites.map(unite => (
                                    <tr key={unite.codunitee}>
                                        <td><Badge bg="info">{unite.codunitee}</Badge></td>
                                        <td><strong>{unite.designation}</strong></td>
                                        <td className="text-center">
                                            <Button variant="warning" size="sm" className="me-2" onClick={() => handleEdit(unite)}>
                                                <FaEdit /> Modifier
                                            </Button>
                                            <Button variant="outline-danger" size="sm" onClick={() => handleDelete(unite)}>
                                                <FaTrash /> Supprimer
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </Table>
                    <div className="text-muted small">
                        {filteredUnites.length} unité(s) affichée(s)
                    </div>
                </>
            )}

            {/* Modal Créer/Modifier */}
            <Modal show={showModal} onHide={() => setShowModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>
                        {currentUnite ? '✏️ Modifier Unité' : '➕ Nouvelle Unité'}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Code Unité *</Form.Label>
                            <Form.Control
                                type="text"
                                name="codunitee"
                                value={formData.codunitee}
                                onChange={handleFormChange}
                                placeholder="Ex: U01 ou KG"
                                required
                                disabled={currentUnite !== null}
                            />
                            <Form.Text className="text-muted">
                                {currentUnite ? 'Le code ne peut pas être modifié' : 'Entrez un code unique'}
                            </Form.Text>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Désignation *</Form.Label>
                            <Form.Control
                                type="text"
                                name="designation"
                                value={formData.designation}
                                onChange={handleFormChange}
                                placeholder="Ex: Kilogramme"
                                required
                            />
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
                    Êtes-vous sûr de vouloir supprimer l'unité{' '}
                    <strong>{currentUnite?.designation}</strong> ?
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

export default UnitesPage;
