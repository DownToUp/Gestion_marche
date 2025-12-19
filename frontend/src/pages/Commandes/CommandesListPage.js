import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Table, Button, Container, Alert } from 'react-bootstrap';
import commandeService from '../../api/commande.service';
import beneficiaireService from '../../api/beneficiaire.service';

const CommandesListPage = () => {
    const [commandes, setCommandes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchCommandes();
    }, []);

    const fetchCommandes = async () => {
        try {
            const [commandesRes, beneficiairesRes] = await Promise.all([
                commandeService.getAllCommandes(),
                beneficiaireService.getAllBeneficiaires()
            ]);

            // Create a map of beneficiary IDs to names
            const beniMap = {};
            beneficiairesRes.data.forEach(b => {
                beniMap[b.codbeni] = b.beneficiaire;
            });

            // Enrich commandes with beneficiary names
            const enrichedCommandes = commandesRes.data.map(cmd => ({
                ...cmd,
                beneficiaire_nom: beniMap[cmd.codbeni] || `ID: ${cmd.codbeni}`
            }));

            setCommandes(enrichedCommandes);
            setLoading(false);
        } catch (err) {
            setError('Erreur lors du chargement des commandes.');
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm("Voulez-vous vraiment supprimer cette commande ?")) {
            try {
                await commandeService.deleteCommande(id);
                fetchCommandes();
            } catch (err) {
                alert("Erreur lors de la suppression");
            }
        }
    };

    if (loading) return <div>Chargement...</div>;

    return (
        <Container className="mt-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h2>Liste des Commandes</h2>
                <Link to="/commandes/new" className="btn btn-primary">
                    + Nouvelle Commande
                </Link>
            </div>

            {error && <Alert variant="danger">{error}</Alert>}

            <Table striped bordered hover responsive>
                <thead>
                    <tr>
                        <th>N°</th>
                        <th>Référence</th>
                        <th>Date</th>
                        <th>Bénéficiaire</th>
                        <th>Observation</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {commandes.map((cmd) => (
                        <tr key={cmd.numcommande}>
                            <td>{cmd.numcommande}</td>
                            <td>{cmd.reference}</td>
                            <td>{new Date(cmd.datcommande).toLocaleDateString()}</td>
                            <td>{cmd.beneficiaire_nom}</td>
                            <td>{cmd.observation}</td>
                            <td>
                                <Button variant="info" size="sm" className="me-2">
                                    Voir
                                </Button>
                                <Button variant="danger" size="sm" onClick={() => handleDelete(cmd.numcommande)}>
                                    Supprimer
                                </Button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </Table>
        </Container>
    );
};

export default CommandesListPage;
