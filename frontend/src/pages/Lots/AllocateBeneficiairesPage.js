import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Container, Row, Col, Table, Button, Modal, Form, Alert, Spinner, Badge } from 'react-bootstrap';
import { FaCheck, FaTimes, FaPlus } from 'react-icons/fa';
import axiosInstance from '../../api/axiosConfig';

// Service helpers (could be moved to a dedicated service file)
const fetchLotArticles = async (idLot) => {
    const response = await axiosInstance.get(`/api/marches/lots/${idLot}/articles`);
    return response.data;
};

const allocateBeneficiaires = async (idLot, codart, allocations) => {
    // Transform allocations to match backend expectation: { lotId, allocations: [{ benefId, articleId, quantity }] }
    // Note: The backend expects 'articleId' which is likely 'codart' (integer) or 'id_ligne'.
    // The allocation.routes.js expects: { lotId, allocations: [{ benefId, articleId, quantity }] }
    // We need to map the frontend allocations to this structure.
    const payload = {
        lotId: idLot,
        allocations: allocations.map(a => ({
            benefId: a.id_benef,
            articleId: codart, // Assuming codart is the article ID expected by backend
            quantity: a.quantite_benef
        }))
    };
    return axiosInstance.post(`/api/allocations/allocate`, payload);
};

const AllocateBeneficiairesPage = () => {
    const { idLot } = useParams(); // lot id from route
    const [articles, setArticles] = useState([]);
    const [selectedArticle, setSelectedArticle] = useState(null);
    const [allocations, setAllocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showModal, setShowModal] = useState(false);

    const loadArticles = async () => {
        try {
            setLoading(true);
            const data = await fetchLotArticles(idLot);
            setArticles(data);
        } catch (err) {
            setError('Erreur lors du chargement des articles du lot');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadArticles();
    }, [idLot]);

    const openAllocationModal = (article) => {
        setSelectedArticle(article);
        // initialise allocations with existing beneficiaries if any
        const init = article.beneficiaires?.map(b => ({ id_benef: b.id_benef, quantite_benef: b.quantite_benef })) || [];
        setAllocations(init);
        setShowModal(true);
    };

    const handleAllocationChange = (index, field, value) => {
        const newAllocs = [...allocations];
        newAllocs[index] = { ...newAllocs[index], [field]: value };
        setAllocations(newAllocs);
    };

    const addAllocationRow = () => {
        setAllocations([...allocations, { id_benef: '', quantite_benef: '' }]);
    };

    const submitAllocations = async () => {
        if (!selectedArticle) return;
        try {
            await allocateBeneficiaires(idLot, selectedArticle.codart, allocations);
            setSuccess('Allocations enregistrées avec succès');
            setShowModal(false);
            loadArticles();
        } catch (err) {
            setError(err.response?.data?.error || 'Erreur lors de l\'allocation');
        }
    };

    return (
        <Container fluid className="py-4">
            <Row className="mb-4">
                <Col>
                    <h2>🗂️ Allocation des bénéficiaires pour le lot {idLot}</h2>
                </Col>
            </Row>

            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
            {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

            {loading ? (
                <div className="text-center py-5">
                    <Spinner animation="border" />
                    <p className="mt-2">Chargement des articles…</p>
                </div>
            ) : (
                <Table striped hover responsive>
                    <thead>
                        <tr>
                            <th>Code</th>
                            <th>Désignation</th>
                            <th>Quantité totale</th>
                            <th>Quantité déjà répartie</th>
                            <th className="text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {articles.map(a => (
                            <tr key={a.id_ligne}>
                                <td><Badge bg="secondary">{a.codart}</Badge></td>
                                <td>{a.designation}</td>
                                <td>{a.quantite}</td>
                                <td>{a.quantite_repartie || 0}</td>
                                <td className="text-center">
                                    <Button variant="primary" size="sm" onClick={() => openAllocationModal(a)}>
                                        <FaPlus /> Allouer
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            )}

            {/* Allocation Modal */}
            <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Allocation pour {selectedArticle?.designation || ''}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {allocations.map((alloc, idx) => (
                        <Row key={idx} className="mb-2 align-items-center">
                            <Col md={5}>
                                <Form.Control
                                    placeholder="Code bénéficiaire"
                                    value={alloc.id_benef}
                                    onChange={e => handleAllocationChange(idx, 'id_benef', e.target.value)}
                                />
                            </Col>
                            <Col md={4}>
                                <Form.Control
                                    type="number"
                                    placeholder="Quantité"
                                    value={alloc.quantite_benef}
                                    onChange={e => handleAllocationChange(idx, 'quantite_benef', e.target.value)}
                                />
                            </Col>
                            <Col md={3} className="text-end">
                                <span className="text-muted">
                                    {selectedArticle?.prix_unitaire && alloc.quantite_benef
                                        ? (parseFloat(alloc.quantite_benef) * parseFloat(selectedArticle.prix_unitaire)).toLocaleString() + ' DA'
                                        : '-'}
                                </span>
                            </Col>
                            <Col md={2} className="text-end">
                                <Button variant="danger" size="sm" onClick={() => setAllocations(allocations.filter((_, i) => i !== idx))}>
                                    <FaTimes />
                                </Button>
                            </Col>
                        </Row>
                    ))}
                    <Button variant="success" size="sm" onClick={addAllocationRow} className="mt-2">
                        <FaPlus /> Ajouter ligne
                    </Button>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowModal(false)}>Annuler</Button>
                    <Button variant="primary" onClick={submitAllocations}>Enregistrer</Button>
                </Modal.Footer>
            </Modal>
        </Container>
    );
};

export default AllocateBeneficiairesPage;
