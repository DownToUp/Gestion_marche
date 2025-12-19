import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Container, Card, Button, Row, Col, Spinner, Alert } from 'react-bootstrap';

const ArticleDetailPage = () => {
  const { codart } = useParams();
  const navigate = useNavigate();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchArticle = async () => {
      setLoading(true);
      setError('');
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setError("Vous n'êtes pas authentifié.");
          setLoading(false);
          return;
        }

        const response = await axios.get(`http://localhost:5000/articles/${codart}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setArticle(response.data);
      } catch (err) {
        setError("Erreur lors de la récupération de l'article.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchArticle();
  }, [codart]);

  const handleDelete = async () => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet article ?')) {
      try {
        const token = localStorage.getItem('token');
        await axios.delete(`http://localhost:5000/articles/${codart}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        navigate('/articles');
      } catch (err) {
        setError("Erreur lors de la suppression de l'article.");
        console.error(err);
      }
    }
  };

  if (loading) return <Container className="text-center mt-5"><Spinner animation="border" /> <p>Chargement de l'article...</p></Container>;
  if (error) return <Alert variant="danger">{error}</Alert>;
  if (!article) return <Alert variant="warning">Article non trouvé.</Alert>;

  return (
    <Container className="mt-4">
      <Link to="/articles" className="btn btn-outline-secondary mb-3">
        <i className="bi bi-arrow-left"></i> Retour à la liste
      </Link>

      <Card className="shadow-sm">
        <Card.Header>
          <h1 className="mb-0">{article.designation}</h1>
        </Card.Header>
        <Card.Body>
          <Row>
            <Col md={6}><strong>Code Article:</strong> {article.codart}</Col>
            <Col md={6}><strong>Prix Unitaire:</strong> {article.pu} €</Col>
          </Row>
          <Row>
            <Col md={6}><strong>Famille:</strong> {article.famille}</Col>
            <Col md={6}><strong>Unité:</strong> {article.unite_designation}</Col>
          </Row>
        </Card.Body>
        <Card.Footer className="text-end">
          <Button variant="primary" as={Link} to={`/articles/edit/${article.codart}`} className="me-2">
            Modifier
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            Supprimer
          </Button>
        </Card.Footer>
      </Card>
    </Container>
  );
};

export default ArticleDetailPage;
