import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Table, Button, Modal, Form, Badge, Alert, Spinner } from 'react-bootstrap';
import { FaFileExcel, FaFilePdf, FaEdit, FaTrash, FaPlus } from 'react-icons/fa';
import axiosInstance from '../../api/axiosConfig';

const BeneficiairesPage = () => {
    const [beneficiaires, setBeneficiaires] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [currentBeneficiaire, setCurrentBeneficiaire] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    const [formData, setFormData] = useState({
        beneficiaire: '',
        nom_complet: ''
    });

    useEffect(() => {
        fetchBeneficiaires();
    }, [searchTerm]);

    const fetchBeneficiaires = async () => {
        try {
            setLoading(true);
            const response = await axiosInstance.get(`/api/beneficiaires?search=${searchTerm}`);
            setBeneficiaires(response.data);
        } catch (err) {
            console.error('Erreur récupération bénéficiaires:', err);
            setError('Erreur lors de la récupération des bénéficiaires');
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
        setCurrentBeneficiaire(null);
        setFormData({ beneficiaire: '', nom_complet: '' });
        setShowModal(true);
    };

    const handleEdit = (beneficiaire) => {
        setCurrentBeneficiaire(beneficiaire);
        setFormData({
            beneficiaire: beneficiaire.beneficiaire || '',
            nom_complet: beneficiaire.nom_complet || ''
        });
        setShowModal(true);
    };

    const handleDelete = (beneficiaire) => {
        setCurrentBeneficiaire(beneficiaire);
        setShowDeleteModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            if (currentBeneficiaire) {
                await axiosInstance.put(`/api/beneficiaires/${currentBeneficiaire.codbeni}`, formData);
                setSuccess('Bénéficiaire modifié avec succès!');
            } else {
                await axiosInstance.post('/api/beneficiaires', formData);
                setSuccess('Bénéficiaire créé avec succès!');
            }
            setShowModal(false);
            fetchBeneficiaires();
        } catch (err) {
            console.error('Erreur sauvegarde bénéficiaire:', err);
            setError(err.response?.data?.error || 'Erreur lors de la sauvegarde');
        }
    };

    const confirmDelete = async () => {
        try {
            await axiosInstance.delete(`/api/beneficiaires/${currentBeneficiaire.codbeni}`);
            setSuccess('Bénéficiaire supprimé avec succès!');
            setShowDeleteModal(false);
            fetchBeneficiaires();
        } catch (err) {
            console.error('Erreur suppression bénéficiaire:', err);
            let errorMessage = err.response?.data?.details || err.response?.data?.error || 'Erreur lors de la suppression';

            if (errorMessage.includes('foreign key') || errorMessage.includes('clé étrangère')) {
                errorMessage = "🚫 Impossible de supprimer ce bénéficiaire car il est lié à d'autres données (marchés, etc.).";
            }

            setError(errorMessage);
            setShowDeleteModal(false);
        }
    };

    const handleExportExcel = async () => {
        try {
            const response = await axiosInstance.get('/api/beneficiaires/export/excel', {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'beneficiaires.xlsx');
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
            const response = await axiosInstance.get('/api/beneficiaires/export/pdf', {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'beneficiaires.pdf');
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
                        <h2 className="mb-0 me-4">🏢 Gestion des Bénéficiaires</h2>
                        <Form.Control
                            type="search"
                            placeholder="Rechercher un bénéficiaire..."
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
                                <th>Bénéficiaire</th>
                                <th>Nom Complet</th>
                                <th className="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {beneficiaires.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="text-center py-4">
                                        Aucun bénéficiaire trouvé
                                    </td>
                                </tr>
                            ) : (
                                beneficiaires.map(beneficiaire => (
                                    <tr key={beneficiaire.codbeni}>
                                        <td><Badge bg="primary">{beneficiaire.codbeni}</Badge></td>
                                        <td>{beneficiaire.beneficiaire}</td>
                                        <td><strong>{beneficiaire.nom_complet}</strong></td>
                                        <td className="text-center">
                                            <Button variant="warning" size="sm" className="me-2" onClick={() => handleEdit(beneficiaire)}>
                                                <FaEdit /> Modifier
                                            </Button>
                                            <Button variant="outline-danger" size="sm" onClick={() => handleDelete(beneficiaire)}>
                                                <FaTrash /> Supprimer
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </Table>
                    <div className="text-muted small">
                        {beneficiaires.length} bénéficiaire(s) affiché(s)
                    </div>
                </>
            )}

            {/* Modal Créer/Modifier */}
            <Modal show={showModal} onHide={() => setShowModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>
                        {currentBeneficiaire ? '✏️ Modifier Bénéficiaire' : '➕ Nouveau Bénéficiaire'}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Bénéficiaire (Abréviation/Type)</Form.Label>
                            <Form.Control
                                type="text"
                                name="beneficiaire"
                                value={formData.beneficiaire}
                                onChange={handleFormChange}
                                placeholder="Ex: DR EQUIPEMENT"
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Nom Complet *</Form.Label>
                            <Form.Control
                                type="text"
                                name="nom_complet"
                                value={formData.nom_complet}
                                onChange={handleFormChange}
                                placeholder="Ex: DIRECTION REGIONALE DE L'EQUIPEMENT"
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
                    Êtes-vous sûr de vouloir supprimer le bénéficiaire{' '}
                    <strong>{currentBeneficiaire?.nom_complet}</strong> ?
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

export default BeneficiairesPage;
