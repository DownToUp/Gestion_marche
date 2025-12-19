import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Button, Badge, Modal, Form, Spinner, Alert, Row, Col, InputGroup } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { useDebounce } from 'use-debounce';
import * as marcheService from '../../services/marche.service';
import * as fournisseurService from '../../services/fournisseur.service';
import * as familleService from '../../services/famille.service';
import * as beneficiaireService from '../../services/beneficiaire.service';

const MarchesPage = () => {
    const navigate = useNavigate();

    // États
    const [marches, setMarches] = useState([]);
    const [existingMarches, setExistingMarches] = useState([]); // For avenant parent selection
    const [fournisseurs, setFournisseurs] = useState([]);
    const [familles, setFamilles] = useState([]);
    const [beneficiaires, setBeneficiaires] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // États pour les filtres
    const [filters, setFilters] = useState({
        search: '',
        codfour: '',
        etat: '',
        type_achat: ''
    });
    const [debouncedFilters] = useDebounce(filters, 500); // Délai de 500ms pour éviter les appels API trop fréquents

    // Pagination
    const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });


    // Modal création
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [formData, setFormData] = useState({
        reference: '', // Will be auto-generated
        objet: '',
        date_marche: new Date().toISOString().split('T')[0],
        date_expiration: (() => {
            const date = new Date();
            date.setFullYear(date.getFullYear() + 1); // Default to 1 year from now
            return date.toISOString().split('T')[0];
        })(),
        type_achat: 'CONTRAT',
        observation: '',
        montant: 0,
        codfour: '',
        codfam: '',
        marche_parent_id: '',
        beneficiaires: [] // Init with empty array
    });
    const [submitting, setSubmitting] = useState(false);

    // Charger les données au montage
    useEffect(() => {
        // On ne charge que les données statiques (fournisseurs, familles) au début
        fetchDropdownData();
    }, []);

    // Recharger les marchés quand les filtres (débattus) ou la page changent
    useEffect(() => {
        fetchMarches();
    }, [debouncedFilters, pagination.page]);

    const fetchMarches = async () => {
        try {
            setLoading(true);
            setError('');
            const params = { ...debouncedFilters, page: pagination.page, limit: 20 };
            const marchesRes = await marcheService.getAllMarches(params);
            setMarches(marchesRes.data.marches || marchesRes.data);
            setPagination({ page: marchesRes.data.page || 1, totalPages: marchesRes.data.totalPages || 1, total: marchesRes.data.total || 0 });
        } catch (err) {
            setError('Erreur lors du chargement des marchés');
        } finally {
            setLoading(false);
        }
    };

    const fetchDropdownData = async () => {
        try {
            const [fournisseursRes, famillesRes, benRes, marchesRes] = await Promise.all([
                fournisseurService.getAllFournisseurs({ limit: 1000 }),
                familleService.getAllFamilles({ limit: 1000 }),
                beneficiaireService.getAllBeneficiaires(),
                marcheService.getAllMarches({ limit: 1000 }) // For avenant parent selection
            ]);
            setFournisseurs(fournisseursRes.data.fournisseurs || fournisseursRes.data);
            setFamilles(famillesRes.data.familles || famillesRes.data);
            setBeneficiaires(benRes.data.beneficiaires || benRes.data);
            setExistingMarches(marchesRes.data.marches || marchesRes.data || []);
        } catch (err) {
            setError('Erreur lors du chargement des données');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
        setPagination(prev => ({ ...prev, page: 1 })); // Reset page à 1 quand on change un filtre
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCreateMarche = async (e) => {
        e.preventDefault();

        if (!formData.objet || !formData.codfour || !formData.codfam) {
            setError('Veuillez remplir tous les champs obligatoires');
            return;
        }

        try {
            setSubmitting(true);
            setError('');

            await marcheService.createMarche(formData);

            // Recharger la liste
            await fetchMarches();

            // Fermer le modal et réinitialiser
            setShowCreateModal(false);
            setFormData({
                reference: '', // Will be auto-generated
                objet: '',
                date_marche: new Date().toISOString().split('T')[0],
                date_expiration: (() => {
                    const date = new Date();
                    date.setFullYear(date.getFullYear() + 1);
                    return date.toISOString().split('T')[0];
                })(),
                type_achat: 'CONTRAT',
                observation: '',
                montant: 0,
                codfour: '',
                codfam: '',
                marche_parent_id: '',
                beneficiaires: []
            });
        } catch (err) {
            setError(err.response?.data?.error || 'Erreur lors de la création du marché');
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteMarche = async (id, reference) => {
        if (!window.confirm(`Êtes-vous sûr de vouloir supprimer le document "${reference}" ?`)) {
            return;
        }

        try {
            await marcheService.deleteMarche(id);
            await fetchMarches(); // Recharger les données
        } catch (err) {
            alert('Erreur lors de la suppression : ' + (err.response?.data?.error || err.message));
        }
    };

    const getEtatBadge = (etat) => {
        const badges = {
            'en_cours': { variant: 'warning', text: 'En cours' }, // Example
            'valide': { variant: 'success', text: 'Validé' }, // Example
            'annule': { variant: 'danger', text: 'Annulé' }, // Example
            'cloture': { variant: 'secondary', text: 'Clôturé' } // Example
        };

        const badge = badges[etat] || { variant: 'secondary', text: etat };
        return <Badge bg={badge.variant}>{badge.text}</Badge>;
    };

    if (loading) {
        return (
            <Container className="mt-4 text-center">
                <Spinner animation="border" role="status">
                    <span className="visually-hidden">Chargement...</span>
                </Spinner>
            </Container>
        );
    }

    return (
        <Container fluid className="mt-4">
            <Card>
                <Card.Header className="d-flex justify-content-between align-items-center">
                    <h4 className="mb-0">
                        <i className="bi bi-file-earmark-text me-2"></i>
                        Gestion des Marchés
                    </h4>
                    <Button variant="primary" onClick={() => setShowCreateModal(true)}>
                        <i className="bi bi-plus-circle me-2"></i>
                        Nouveau Marché
                    </Button>
                </Card.Header>

                <Card.Body>
                    {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

                    {/* Filtres */}
                    <Row className="mb-3">
                        <Col md={4}>
                            <InputGroup>
                                <InputGroup.Text><i className="bi bi-search"></i></InputGroup.Text>
                                <Form.Control
                                    type="search"
                                    placeholder="Rechercher..."
                                    name="search"
                                    value={filters.search}
                                    onChange={handleFilterChange}
                                />
                            </InputGroup>
                        </Col>
                        <Col md={4}>
                            <Form.Select name="codfour" value={filters.codfour} onChange={handleFilterChange}>
                                <option value="">Tous les fournisseurs</option>
                                {fournisseurs.map(f => (
                                    <option key={f.codfour} value={f.codfour}>{f.designation}</option>
                                ))}
                            </Form.Select>
                        </Col>
                        <Col md={2}>
                            <Form.Select name="type_achat" value={filters.type_achat} onChange={handleFilterChange}>
                                <option value="">Tous types</option>
                                <option value="CONTRAT">Contrat</option>
                                <option value="BCM">BCM</option>
                                <option value="AVENANT">Avenant</option>
                            </Form.Select>
                        </Col>
                        <Col md={2}>
                            <Form.Select name="etat" value={filters.etat} onChange={handleFilterChange}>
                                <option value="">Tous les états</option>
                                <option value="en_cours">En cours</option>
                                <option value="valide">Validé</option>
                                <option value="cloture">Clôturé</option>
                                <option value="annule">Annulé</option>
                            </Form.Select>
                        </Col>
                    </Row>

                    {loading && (
                        <div className="text-center">
                            <Spinner animation="border" size="sm" /> Chargement...
                        </div>
                    )}

                    {marches.length === 0 ? (
                        <Alert variant="info">
                            Aucun marché trouvé. Cliquez sur "Nouveau Marché" pour en créer un.
                        </Alert>
                    ) : (
                        <Table responsive striped bordered hover>
                            <thead>
                                <tr>
                                    <th>Référence</th>
                                    <th>Type</th>
                                    <th>Objet</th>
                                    <th>Fournisseur</th>
                                    <th>Famille</th>
                                    <th>Date</th>
                                    <th className="text-end">Montant</th>
                                    <th>État</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {marches.map((marche) => (
                                    <tr key={marche.id || marche.id_marche}>
                                        <td>
                                            <Button
                                                variant="link"
                                                className="text-decoration-none p-0"
                                                onClick={() => navigate(`/marches/${marche.id || marche.id_marche}`)}
                                            >
                                                <strong>{marche.reference}</strong>
                                            </Button>
                                        </td>
                                        <td><Badge bg="info">{marche.type_achat || 'CONTRAT'}</Badge></td>
                                        <td>{marche.objet}</td>
                                        <td>{marche.fournisseur_nom || '-'}</td>
                                        <td>{marche.famille_nom || '-'}</td>
                                        <td>{marche.date_doc ? new Date(marche.date_doc).toLocaleDateString() : '-'}</td>
                                        <td className="text-end">{(marche.montant || 0).toLocaleString('fr-FR')} TND</td>
                                        <td>{getEtatBadge(marche.etat)}</td>
                                        <td>
                                            <Button
                                                variant="outline-primary"
                                                size="sm"
                                                className="me-2"
                                                onClick={() => navigate(`/marches/${marche.id || marche.id_marche}`)}
                                                title="Détails"
                                            >
                                                <i className="bi bi-eye"></i>
                                            </Button>
                                            <Button
                                                variant="outline-warning"
                                                size="sm"
                                                className="me-2"
                                                onClick={() => navigate(`/marches/${marche.id || marche.id_marche}/edit`)}
                                                title="Éditer Lots & Articles"
                                            >
                                                <i className="bi bi bi-pencil-square"></i>
                                            </Button>
                                            <Button
                                                variant="outline-danger"
                                                size="sm"
                                                onClick={() => handleDeleteMarche(marche.id || marche.id_marche, marche.reference)}
                                                title="Supprimer"
                                            >
                                                <i className="bi bi-trash"></i>
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    )}
                </Card.Body>
            </Card>

            {/* Modal Création Marché */}
            <Modal show={showCreateModal} onHide={() => !submitting && setShowCreateModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Créer un Nouveau Marché</Modal.Title>
                </Modal.Header>

                <Form onSubmit={handleCreateMarche}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label>Référence</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Laisser vide pour génération automatique (ex: MC0001/2025)"
                                value={formData.reference}
                                onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                            />
                            <Form.Text className="text-muted">
                                Si laissé vide, la référence sera générée automatiquement selon le type (MC pour Contrat, BC pour BCM)
                            </Form.Text>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Objet <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder="Objet du marché"
                                value={formData.objet}
                                onChange={(e) => setFormData({ ...formData, objet: e.target.value })}
                                required
                            />
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Type de marché <span className="text-danger">*</span></Form.Label>
                            <Form.Select name="type_achat"
                                value={formData.type_achat}
                                onChange={handleFormChange}
                                required
                            >
                                <option value="CONTRAT">Marché avec Contrat (délais de livraison)</option>
                                <option value="BCM">Bon de Commande Mécanisé (ouvert 1+ ans)</option>
                                <option value="AVENANT">Avenant à un marché existant</option>
                            </Form.Select>
                        </Form.Group>

                        {formData.type_achat === 'AVENANT' && (
                            <Form.Group className="mb-3">
                                <Form.Label>Marché Parent <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    name="marche_parent_id"
                                    value={formData.marche_parent_id || ''}
                                    onChange={handleFormChange}
                                    required={formData.type_achat === 'AVENANT'}
                                >
                                    <option value="">-- Sélectionner le marché parent --</option>
                                    {existingMarches.map(marche => (
                                        <option key={marche.id_marche} value={marche.id_marche}>
                                            {marche.reference} - {marche.objet}
                                        </option>
                                    ))}
                                </Form.Select>
                                <Form.Text className="text-muted">
                                    L'avenant sera lié à ce marché existant
                                </Form.Text>
                            </Form.Group>
                        )}

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Fournisseur <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="codfour"
                                        value={formData.codfour}
                                        onChange={handleFormChange}
                                        required
                                    >
                                        <option value="">-- Sélectionner --</option>
                                        {fournisseurs.map(f => (
                                            <option key={f.codfour} value={f.codfour}>{f.designation}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Famille <span className="text-danger">*</span></Form.Label>
                                    <Form.Select
                                        name="codfam"
                                        value={formData.codfam}
                                        onChange={handleFormChange}
                                        required
                                    >
                                        <option value="">-- Sélectionner --</option>
                                        {familles.map(f => (
                                            <option key={f.codfam} value={f.codfam}>{f.famille}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Bénéficiaires Concernés par ce Marché</Form.Label>
                            <div className="border rounded p-3" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                {beneficiaires.length === 0 ? (
                                    <p className="text-muted mb-0">Aucun bénéficiaire disponible</p>
                                ) : (
                                    beneficiaires.map(b => (
                                        <Form.Check
                                            key={b.codbeni}
                                            type="checkbox"
                                            id={`benef-${b.codbeni}`}
                                            label={`${b.codbeni} - ${b.beneficiaire}`}
                                            checked={formData.beneficiaires.includes(b.codbeni)}
                                            onChange={(e) => {
                                                const selected = e.target.checked
                                                    ? [...formData.beneficiaires, b.codbeni]
                                                    : formData.beneficiaires.filter(id => id !== b.codbeni);
                                                setFormData({ ...formData, beneficiaires: selected });
                                            }}
                                            className="mb-2"
                                        />
                                    ))
                                )}
                            </div>
                            <Form.Text className="text-muted">
                                Cochez les bénéficiaires qui seront concernés par ce marché
                            </Form.Text>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Structure des Lots</Form.Label>
                            <Alert variant="info">
                                <strong>Information :</strong> Les lots seront créés après la création du marché depuis la page de détails.
                                Chaque lot représente une subdivision géographique ou sectorielle du marché (ex: Tunis, Sfax, Bizerte...).
                            </Alert>
                            <div className="text-muted small">
                                <p className="mb-1"><strong>Exemples de lots typiques :</strong></p>
                                <ul className="mb-0">
                                    <li>Lot Nord (Bizerte, Béja, Jendouba)</li>
                                    <li>Lot Centre (Tunis, Ariana, Ben Arous)</li>
                                    <li>Lot Sud (Sfax, Gabès, Médenine)</li>
                                </ul>
                            </div>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Row>
                                <Col>
                                    <Form.Label>Date du document</Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="date_marche"
                                        value={formData.date_marche}
                                        onChange={handleFormChange}
                                    />
                                </Col>
                                <Col>
                                    <Form.Label>Date d'expiration</Form.Label>
                                    <Form.Control
                                        type="date"
                                        name="date_expiration"
                                        value={formData.date_expiration}
                                        onChange={handleFormChange}
                                    />
                                </Col>
                            </Row>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Observation</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                name="observation"
                                value={formData.observation}
                                onChange={handleFormChange} />
                        </Form.Group>
                    </Modal.Body>

                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => setShowCreateModal(false)} disabled={submitting}>
                            Annuler
                        </Button>
                        <Button variant="primary" type="submit" disabled={submitting}>
                            {submitting ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Création...
                                </>
                            ) : (
                                <>
                                    <i className="bi bi-check-circle me-2"></i>
                                    Créer le Marché
                                </>
                            )}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </Container>
    );
};

export default MarchesPage;
