import React, { useState } from 'react';
import axiosInstance from '../api/axiosConfig';
import { useNavigate } from 'react-router-dom';
import { Card, Form, Button, Alert, Spinner, Container } from 'react-bootstrap';
import './LandingPage.css'; // Importer le CSS pour l'arrière-plan

const LoginPage = () => {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    try {
      // FIX: Added /api prefix to match backend route configuration
      const response = await axiosInstance.post('/api/auth/login', {
        login,
        password,
      });

      // Store the token in localStorage
      localStorage.setItem('token', response.data.token);

      // Redirect to the dashboard or main page
      navigate('/dashboard');
      window.location.reload(); // Force a reload to update the auth state in App.js

    } catch (err) {
      setError(err.response?.data?.error || 'Erreur de connexion. Veuillez réessayer.');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="landing-page-wrapper"> {/* Utiliser la même classe que LandingPage pour l'arrière-plan */}
      <Container className="d-flex justify-content-center align-items-center">
        <Card className="p-4 shadow-lg border-0 login-card" style={{ width: '100%', maxWidth: '400px' }}>
          <Card.Body>
            <div className="text-center mb-4">
              <h2 className="fw-bold">Gestion de Marchés</h2>
              <p className="text-muted">Veuillez vous connecter pour continuer</p>
            </div>
            <Form onSubmit={handleSubmit}>
              <Form.Group className="mb-3" controlId="login">
                <Form.Label>Identifiant</Form.Label>
                <Form.Control
                  type="text"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  required
                  placeholder="Entrez votre identifiant"
                  size="lg"
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="password">
                <Form.Label>Mot de passe</Form.Label>
                <Form.Control
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Mot de passe"
                  size="lg"
                />
              </Form.Group>

              {error && <Alert variant="danger" className="mt-3">{error}</Alert>}

              <div className="d-grid">
                <Button variant="primary" type="submit" size="lg" disabled={isSubmitting}>
                  {isSubmitting ? <><Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" /> Connexion...</> : 'Se connecter'}
                </Button>
              </div>
            </Form>
          </Card.Body>
        </Card>
      </Container>
    </div>
  );
};

export default LoginPage;