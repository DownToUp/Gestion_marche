import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Table, Button, Modal, Form, Badge, Alert, Spinner } from 'react-bootstrap';
import { FaFileExcel, FaFilePdf, FaEdit, FaTrash, FaPlus } from 'react-icons/fa';
import axiosInstance from '../../api/axiosConfig';

const ArticlesPage = () => {
    const [articles, setArticles] = useState([]);
    const [familles, setFamilles] = useState([]);
    const [unites, setUnites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [currentArticle, setCurrentArticle] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedFamille, setSelectedFamille] = useState('');

    const [formData, setFormData] = useState({
        designation: '',
        codfam: '',
        unite: '',
        pu: ''
    });

    useEffect(() => {
        fetchArticles();
        fetchFamilles();
        fetchUnites();
    }, [searchTerm, selectedFamille]);

    const fetchArticles = async () => {
        try {
            setLoading(true);
            const response = await axiosInstance.get(`/api/articles?search=${searchTerm}&codfam=${selectedFamille}`);
            setArticles(response.data);
        } catch (err) {
            console.error('Erreur récupération articles:', err);
            setError('Erreur lors de la récupération des articles');
        } finally {
            setLoading(false);
        }
    };

    const fetchFamilles = async () => {
        try {
            const response = await axiosInstance.get('/api/familles');
            setFamilles(response.data);
        } catch (err) {
            console.error('Erreur récupération familles:', err);
        }
    };

    const fetchUnites = async () => {
        try {
            const response = await axiosInstance.get('/api/unites');
            setUnites(response.data);
        } catch (err) {
            console.error('Erreur récupération unités:', err);
        }
    };

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    const handleFamilleFilter = (e) => {
        setSelectedFamille(e.target.value);
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleAdd = () => {
        setCurrentArticle(null);
        setFormData({ designation: '', codfam: '', unite: '', pu: '' });
        setShowModal(true);
    };

    const handleEdit = (article) => {
        setCurrentArticle(article);
        setFormData({
            designation: article.designation || '',
            codfam: article.codfam || '',
            unite: article.code_unite || '',
            pu: article.pu || ''
        });
        setShowModal(true);
    };

    const handleDelete = (article) => {
        setCurrentArticle(article);
        setShowDeleteModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        try {
            if (currentArticle) {
                await axiosInstance.put(`/api/articles/${currentArticle.codart}`, formData);
                setSuccess('Article modifié avec succès!');
            } else {
                await axiosInstance.post('/api/articles', formData);
                setSuccess('Article créé avec succès!');
            }
            setShowModal(false);
            fetchArticles();
        } catch (err) {
            console.error('Erreur sauvegarde article:', err);
            setError(err.response?.data?.error || 'Erreur lors de la sauvegarde');
        }
    };

    const confirmDelete = async () => {
        try {
            await axiosInstance.delete(`/api/articles/${currentArticle.codart}`);
            setSuccess('Article supprimé avec succès!');
            setShowDeleteModal(false);
            fetchArticles();
        } catch (err) {
            console.error('Erreur suppression article:', err);
            let errorMessage = err.response?.data?.details || err.response?.data?.error || 'Erreur lors de la suppression';

            if (errorMessage.includes('foreign key') || errorMessage.includes('clé étrangère')) {
                errorMessage = "🚫 Impossible de supprimer cet article car il est utilisé dans des marchés ou des commandes.";
            }

            setError(errorMessage);
            setShowDeleteModal(false);
        }
    };

    const handleExportExcel = async () => {
        try {
            const response = await axiosInstance.get('/api/articles/export/excel', {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'articles.xlsx');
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
            const response = await axiosInstance.get('/api/articles/export/pdf', {
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'articles.pdf');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Erreur export PDF:', err);
            setError("Erreur lors de l'export PDF");
        }
    };

    const formatPrice = (price) => {
        if (!price) return '-';
        return new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND', minimumFractionDigits: 3 }).format(price);
    };

    return (
        <Container fluid className="py-4">
            <Row className="mb-4">
                <Col>
                    <div className="d-flex justify-content-between align-items-center">
                        <h2>📝 Gestion des Articles</h2>
                        <div className="d-flex gap-2">
                            <Button variant="success" onClick={handleExportExcel} size="sm">
                                <FaFileExcel /> Excel
                            </Button>
                            <Button variant="danger" onClick={handleExportPDF} size="sm">
                                <FaFilePdf /> PDF
                            </Button>
                            <Button variant="primary" onClick={handleAdd} size="sm">
                                <FaPlus /> Ajouter Article
                            </Button>
                        </div>
                    </div>
                </Col>
            </Row>

            {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}
            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

            <Row className="mb-3">
                <Col md={6}>
                    <Form.Control
                        type="search"
                        placeholder="🔍 Rechercher par code ou désignation..."
                        value={searchTerm}
                        onChange={handleSearch}
                    />
                </Col>
                <Col md={6}>
                    <Form.Select value={selectedFamille} onChange={handleFamilleFilter}>
                        <option value="">📦 Toutes les familles</option>
                        {familles.map(f => (
                            <option key={f.codfam} value={f.codfam}>{f.famille}</option>
                        ))}
                    </Form.Select>
                </Col>
            </Row>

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
                                <th>Désignation</th>
                                <th>Famille</th>
                                <th>Unité</th>
                                <th>Prix Unit.</th>
                                <th className="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {articles.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="text-center py-4">
                                        Aucun article trouvé
                                    </td>
                                </tr>
                            ) : (
                                articles.map(article => (
                                    <tr key={article.codart}>
                                        <td><Badge bg="secondary">{article.codart}</Badge></td>
                                        <td><strong>{article.designation}</strong></td>
                                        <td>{article.famille || '-'}</td>
                                        <td>{article.unite_designation || '-'}</td>
                                        <td className="text-nowrap">{formatPrice(article.pu)}</td>
                                        <td className="text-center">
                                            <Button variant="warning" size="sm" className="me-2" onClick={() => handleEdit(article)}>
                                                <FaEdit /> Modifier
                                            </Button>
                                            <Button variant="outline-danger" size="sm" onClick={() => handleDelete(article)}>
                                                <FaTrash /> Supprimer
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </Table>
                    <div className="text-muted small">
                        {articles.length} article(s) affiché(s)
                    </div>
                </>
            )}

            <Modal show={showModal} onHide={() => setShowModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>
                        {currentArticle ? '✏️ Modifier Article' : '➕ Nouvel Article'}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        {currentArticle && (
                            <Alert variant="info" className="mb-3">
                                Code: <strong>{currentArticle.codart}</strong> (généré automatiquement)
                            </Alert>
                        )}

                        <Form.Group className="mb-3">
                            <Form.Label>Désignation *</Form.Label>
                            <Form.Control
                                type="text"
                                name="designation"
                                value={formData.designation}
                                onChange={handleFormChange}
                                placeholder="Ex: Sable 8/16"
                                required
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Famille *</Form.Label>
                            <Form.Select
                                name="codfam"
                                value={formData.codfam}
                                onChange={handleFormChange}
                                required
                            >
                                <option value="">Sélectionner une famille</option>
                                {familles.map(f => (
                                    <option key={f.codfam} value={f.codfam}>{f.famille}</option>
                                ))}
                            </Form.Select>
                            <Form.Text className="text-muted">
                                Le code article sera généré automatiquement basé sur la famille
                            </Form.Text>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Unité</Form.Label>
                            <Form.Select
                                name="unite"
                                value={formData.unite}
                                onChange={handleFormChange}
                            >
                                <option value="">Sélectionner une unité</option>
                                {unites.map(u => (
                                    <option key={u.codunitee} value={u.codunitee}>{u.designation}</option>
                                ))}
                            </Form.Select>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Prix Unitaire (TND)</Form.Label>
                            <Form.Control
                                type="number"
                                step="0.001"
                                name="pu"
                                value={formData.pu}
                                onChange={handleFormChange}
                                placeholder="0.000"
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

            <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
                <Modal.Header closeButton>
                    <Modal.Title>⚠️ Confirmation</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    Êtes-vous sûr de vouloir supprimer l'article{' '}
                    <strong>{currentArticle?.designation}</strong> ({currentArticle?.codart}) ?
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

export default ArticlesPage;
