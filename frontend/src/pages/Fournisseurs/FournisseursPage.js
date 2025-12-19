import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Table, Button, Modal, Form, Badge, Alert, Spinner } from 'react-bootstrap';
import { FaFileExcel, FaFilePdf, FaEdit, FaTrash, FaPlus } from 'react-icons/fa';
import axiosInstance from '../../api/axiosConfig';

const FournisseursPage = () => {
    const [fournisseurs, setFournisseurs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [currentFournisseur, setCurrentFournisseur] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Form data
    const [formData, setFormData] = useState({
        abrfour: '',
        designation: '',
        adresse: '',
        tel: '',
        fax: '',
        representant: '',
        email: ''
    });

    useEffect(() => {
        console.log('FournisseursPage mounted');
        fetchFournisseurs();
    }, []);

    const fetchFournisseurs = async (search = '') => {
        try {
            setLoading(true);
            const response = await axiosInstance.get(`/api/fournisseurs?search=${search}`);
            setFournisseurs(response.data);
        } catch (err) {
            console.error('Erreur récupération fournisseurs:', err);
            setError('Erreur lors de la récupération des fournisseurs');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        const value = e.target.value;
        setSearchTerm(value);
        fetchFournisseurs(value);
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleAdd = () => {
        setCurrentFournisseur(null);
        setFormData({
            abrfour: '',
            designation: '',
            adresse: '',
            tel: '',
            fax: '',
            representant: '',
            email: ''
        });
        setShowModal(true);
    };

    const handleEdit = (fournisseur) => {
        setCurrentFournisseur(fournisseur);
        setFormData({
            abrfour: fournisseur.abrfour || '',
            designation: fournisseur.designation || '',
            adresse: fournisseur.adresse || '',
            tel: fournisseur.tel || '',
            fax: fournisseur.fax || '',
            representant: fournisseur.representant || '',
            email: fournisseur.email || ''
        });
        setShowModal(true);
    };

    const handleDelete = (fournisseur) => {
        setCurrentFournisseur(fournisseur);
        setShowDeleteModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            if (currentFournisseur) {
                // Update
                await axiosInstance.put(`/api/fournisseurs/${currentFournisseur.codfour}`, formData);
                setSuccess('Fournisseur modifié avec succès!');
            } else {
                // Create
                await axiosInstance.post('/api/fournisseurs', formData);
                setSuccess('Fournisseur créé avec succès!');
            }
            setShowModal(false);
            fetchFournisseurs(searchTerm);
        } catch (err) {
            console.error('Erreur sauvegarde fournisseur:', err);
            setError(err.response?.data?.error || 'Erreur lors de la sauvegarde');
        }
    };

    const confirmDelete = async () => {
        try {
            await axiosInstance.delete(`/api/fournisseurs/${currentFournisseur.codfour}`);
            setSuccess('Fournisseur supprimé avec succès!');
            setShowDeleteModal(false);
            fetchFournisseurs(searchTerm);
        } catch (err) {
            console.error('Erreur suppression fournisseur:', err);
            // Affiche les détails de l'erreur si disponibles (ex: contrainte clé étrangère)
            let errorMessage = err.response?.data?.details || err.response?.data?.error || 'Erreur lors de la suppression';

            if (errorMessage.includes('foreign key') || errorMessage.includes('clé étrangère') || errorMessage.includes('violates foreign key constraint')) {
                errorMessage = "🚫 Impossible de supprimer ce fournisseur car il est lié à un ou plusieurs marchés.";
            }

            setError(errorMessage);
            setShowDeleteModal(false);
        }
    };

    const handleExportExcel = async () => {
        try {
            const response = await axiosInstance.get('/api/fournisseurs/export/excel', {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'fournisseurs.xlsx');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Erreur export Excel:', err);
            setError('Erreur lors de l\'export Excel');
        }
    };

    const handleExportPDF = async () => {
        try {
            const response = await axiosInstance.get('/api/fournisseurs/export/pdf', {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'fournisseurs.pdf');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Erreur export PDF:', err);
            setError('Erreur lors de l\'export PDF');
        }
    };

    return (
        <Container fluid className="py-4">
            <Row className="mb-4">
                <Col>
                    <div className="d-flex justify-content-between align-items-center">
                        <h2>👤 Gestion des Fournisseurs</h2>
                        <div className="d-flex gap-2">
                            <Button variant="success" onClick={handleExportExcel} size="sm">
                                <FaFileExcel /> Excel
                            </Button>
                            <Button variant="danger" onClick={handleExportPDF} size="sm">
                                <FaFilePdf /> PDF
                            </Button>
                            <Button variant="primary" onClick={handleAdd} size="sm">
                                <FaPlus /> Ajouter Fournisseur
                            </Button>
                        </div>
                    </div>
                </Col>
            </Row>

            {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}
            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

            {/* Recherche */}
            <Row className="mb-3">
                <Col md={6}>
                    <Form.Control
                        type="search"
                        placeholder="🔍 Rechercher par désignation, abréviation, email ou représentant..."
                        value={searchTerm}
                        onChange={handleSearch}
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
                <>
                    <Table striped hover responsive>
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Abréviation</th>
                                <th>Désignation</th>
                                <th>Téléphone</th>
                                <th>Fax</th>
                                <th>Email</th>
                                <th>Représentant</th>
                                <th className="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {fournisseurs.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="text-center py-4">
                                        Aucun fournisseur trouvé
                                    </td>
                                </tr>
                            ) : (
                                fournisseurs.map(fournisseur => (
                                    <tr key={fournisseur.codfour}>
                                        <td><Badge bg="secondary">{fournisseur.codfour}</Badge></td>
                                        <td>{fournisseur.abrfour}</td>
                                        <td><strong>{fournisseur.designation}</strong></td>
                                        <td>{fournisseur.tel || '-'}</td>
                                        <td>{fournisseur.fax || '-'}</td>
                                        <td>{fournisseur.email || '-'}</td>
                                        <td>{fournisseur.representant || '-'}</td>
                                        <td className="text-center">
                                            <Button variant="warning" size="sm" className="me-2" onClick={() => handleEdit(fournisseur)}>
                                                <FaEdit /> Modifier
                                            </Button>
                                            <Button variant="outline-danger" size="sm" onClick={() => handleDelete(fournisseur)}>
                                                <FaTrash /> Supprimer
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </Table>
                    <div className="text-muted small">
                        {fournisseurs.length} fournisseur(s) affiché(s)
                    </div>
                </>
            )}

            {/* Modal Créer/Modifier */}
            <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>
                        {currentFournisseur ? '✏️ Modifier Fournisseur' : '➕ Nouveau Fournisseur'}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Abréviation</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="abrfour"
                                        value={formData.abrfour}
                                        onChange={handleFormChange}
                                        placeholder="Ex: ABC"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Désignation *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="designation"
                                        value={formData.designation}
                                        onChange={handleFormChange}
                                        placeholder="Nom du fournisseur"
                                        required
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Adresse</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                name="adresse"
                                value={formData.adresse}
                                onChange={handleFormChange}
                                placeholder="Adresse complète"
                            />
                        </Form.Group>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Téléphone</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="tel"
                                        value={formData.tel}
                                        onChange={handleFormChange}
                                        placeholder="Ex: +213 555 123456"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Fax</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="fax"
                                        value={formData.fax}
                                        onChange={handleFormChange}
                                        placeholder="Ex: +213 555 654321"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Représentant</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="representant"
                                        value={formData.representant}
                                        onChange={handleFormChange}
                                        placeholder="Nom du représentant"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Email</Form.Label>
                                    <Form.Control
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleFormChange}
                                        placeholder="email@example.com"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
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
                    Êtes-vous sûr de vouloir supprimer le fournisseur{' '}
                    <strong>{currentFournisseur?.designation}</strong> ?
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

export default FournisseursPage;
