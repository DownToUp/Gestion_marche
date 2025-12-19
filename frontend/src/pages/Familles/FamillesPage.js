import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Table, Button, Modal, Form, Badge, Alert, Spinner } from 'react-bootstrap';
import { FaFileExcel, FaFilePdf, FaEdit, FaTrash, FaPlus } from 'react-icons/fa';
import axiosInstance from '../../api/axiosConfig';

const FamillesPage = () => {
    const [familles, setFamilles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [currentFamille, setCurrentFamille] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Form data
    const [formData, setFormData] = useState({
        codfam: '',
        famille: ''
    });

    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchFamilles();
    }, [searchTerm]);

    const fetchFamilles = async () => {
        try {
            setLoading(true);
            const response = await axiosInstance.get(`/api/familles?search=${searchTerm}`);
            setFamilles(response.data);
        } catch (err) {
            console.error('Erreur récupération familles:', err);
            setError('Erreur lors de la récupération des familles');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleAdd = () => {
        setCurrentFamille(null);
        setFormData({ codfam: '', famille: '' });
        setShowModal(true);
    };

    const handleEdit = (famille) => {
        setCurrentFamille(famille);
        setFormData({
            codfam: famille.codfam || '',
            famille: famille.famille || ''
        });
        setShowModal(true);
    };

    const handleDelete = (famille) => {
        setCurrentFamille(famille);
        setShowDeleteModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            if (currentFamille) {
                // Update
                await axiosInstance.put(`/api/familles/${currentFamille.codfam}`, formData);
                setSuccess('Famille modifiée avec succès!');
            } else {
                // Create
                await axiosInstance.post('/api/familles', formData);
                setSuccess('Famille créée avec succès!');
            }
            setShowModal(false);
            fetchFamilles();
        } catch (err) {
            console.error('Erreur sauvegarde famille:', err);
            setError(err.response?.data?.error || 'Erreur lors de la sauvegarde');
        }
    };

    const confirmDelete = async () => {
        try {
            await axiosInstance.delete(`/api/familles/${currentFamille.codfam}`);
            setSuccess('Famille supprimée avec succès!');
            setShowDeleteModal(false);
            fetchFamilles();
        } catch (err) {
            console.error('Erreur suppression famille:', err);
            let errorMessage = err.response?.data?.details || err.response?.data?.error || 'Erreur lors de la suppression';

            if (errorMessage.includes('foreign key') || errorMessage.includes('clé étrangère')) {
                errorMessage = "🚫 Impossible de supprimer cette famille car elle est liée à des articles.";
            }

            setError(errorMessage);
            setShowDeleteModal(false);
        }
    };

    const handleExportExcel = async () => {
        try {
            const response = await axiosInstance.get('/api/familles/export/excel', {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'familles.xlsx');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Erreur export Excel:', err);
            setError("Erreur lors de l'export Excel");
        }
    };

    const handleExportPDF = async () => {
        try {
            const response = await axiosInstance.get('/api/familles/export/pdf', {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'familles.pdf');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Erreur export PDF:', err);
            setError("Erreur lors de l'export PDF");
        }
    };

    return (
        <Container fluid className="py-4">
            <Row className="mb-4">
                <Col md={8}>
                    <div className="d-flex align-items-center">
                        <h2 className="mb-0 me-4">📦 Gestion des Familles</h2>
                        <Form.Control
                            type="search"
                            placeholder="Rechercher une famille..."
                            className="w-50"
                            value={searchTerm}
                            onChange={handleSearch}
                        />
                    </div>
                </Col>
                <Col md={4} className="text-end">
                    <div className="d-flex gap-2 justify-content-end">
                        <Button variant="success" onClick={handleExportExcel} size="sm">
                            <FaFileExcel /> Excel
                        </Button>
                        <Button variant="danger" onClick={handleExportPDF} size="sm">
                            <FaFilePdf /> PDF
                        </Button>
                        <Button variant="primary" onClick={handleAdd} size="sm">
                            <FaPlus /> Ajouter
                        </Button>
                    </div>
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
                                <th>Code Famille</th>
                                <th>Nom de la Famille</th>
                                <th className="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {familles.length === 0 ? (
                                <tr>
                                    <td colSpan="3" className="text-center py-4">
                                        Aucune famille trouvée
                                    </td>
                                </tr>
                            ) : (
                                familles.map(famille => (
                                    <tr key={famille.codfam}>
                                        <td><Badge bg="info">{famille.codfam}</Badge></td>
                                        <td><strong>{famille.famille}</strong></td>
                                        <td className="text-center">
                                            <Button variant="warning" size="sm" className="me-2" onClick={() => handleEdit(famille)}>
                                                <FaEdit /> Modifier
                                            </Button>
                                            <Button variant="outline-danger" size="sm" onClick={() => handleDelete(famille)}>
                                                <FaTrash /> Supprimer
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </Table>
                    <div className="text-muted small">
                        {familles.length} famille(s) affichée(s)
                    </div>
                </>
            )}

            {/* Modal Créer/Modifier */}
            <Modal show={showModal} onHide={() => setShowModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>
                        {currentFamille ? '✏️ Modifier Famille' : '➕ Nouvelle Famille'}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Code Famille *</Form.Label>
                            <Form.Control
                                type="number"
                                name="codfam"
                                value={formData.codfam}
                                onChange={handleFormChange}
                                placeholder="Ex: 1"
                                required
                                disabled={currentFamille !== null}
                            />
                            <Form.Text className="text-muted">
                                {currentFamille ? 'Le code ne peut pas être modifié' : 'Entrez un code numérique unique'}
                            </Form.Text>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Nom de la Famille *</Form.Label>
                            <Form.Control
                                type="text"
                                name="famille"
                                value={formData.famille}
                                onChange={handleFormChange}
                                placeholder="Ex: Produits de carrière"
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
                    Êtes-vous sûr de vouloir supprimer la famille{' '}
                    <strong>{currentFamille?.famille}</strong> ?
                    <br />
                    <small className="text-danger">
                        Note: Cette action peut échouer si des articles sont liés à cette famille.
                    </small>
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

export default FamillesPage;
