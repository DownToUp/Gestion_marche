import React, { useState, useEffect } from 'react';
import { Container, Table, Alert } from 'react-bootstrap';
import SearchBar from '../../components/common/SearchBar';
import ExportButtons from '../../components/common/ExportButtons';
import familleService from '../../api/famille.service';

const FamillesListPage = () => {
    const [familles, setFamilles] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchFamilles();
    }, []);

    const fetchFamilles = async () => {
        try {
            const response = await familleService.getAllFamilles();
            setFamilles(response.data);
            setLoading(false);
        } catch (err) {
            console.error(err);
            setError('Erreur lors du chargement des familles');
            setLoading(false);
        }
    };

    const filteredFamilles = familles.filter(f =>
        f.famille?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        f.codfam?.toString().includes(searchTerm)
    );

    const columns = [
        { key: 'codfam', label: 'Code' },
        { key: 'famille', label: 'Famille' }
    ];

    if (loading) return <Container className="mt-4"><h3>Chargement...</h3></Container>;
    if (error) return <Container className="mt-4"><Alert variant="danger">{error}</Alert></Container>;

    return (
        <Container className="mt-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h2>📂 Familles</h2>
                <ExportButtons
                    data={filteredFamilles}
                    filename="familles"
                    columns={columns}
                />
            </div>

            <SearchBar
                value={searchTerm}
                onChange={setSearchTerm}
                placeholder="Rechercher une famille..."
            />

            <Table striped bordered hover responsive>
                <thead>
                    <tr>
                        <th>Code</th>
                        <th>Famille</th>
                    </tr>
                </thead>
                <tbody>
                    {filteredFamilles.length === 0 ? (
                        <tr>
                            <td colSpan="2" className="text-center">Aucune famille trouvée</td>
                        </tr>
                    ) : (
                        filteredFamilles.map((famille) => (
                            <tr key={famille.codfam}>
                                <td>{famille.codfam}</td>
                                <td>{famille.famille}</td>
                            </tr>
                        ))
                    )}
                </tbody>
            </Table>

            <div className="mt-3 text-muted">
                Total : {filteredFamilles.length} famille(s)
            </div>
        </Container>
    );
};

export default FamillesListPage;
