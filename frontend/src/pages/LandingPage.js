import React from 'react';
import { Link } from 'react-router-dom';
import { Container, Button } from 'react-bootstrap';
import './LandingPage.css'; // Fichier CSS pour le style de la page

const LandingPage = () => {
  return (
    <div className="landing-page-wrapper">
      <div className="landing-overlay"></div>
      <Container className="landing-content text-center text-white">
        <h1 className="display-3 fw-bold">Gestion de Marchés</h1>
        <p className="lead my-4">
          Une solution complète pour la gestion des marchés publics, des bons de commande, et le suivi des livraisons. Optimisez vos processus d'achat et de logistique avec une plateforme centralisée et efficace.
        </p>
        <Link to="/login">
          <Button variant="primary" size="lg">
            Accéder à l'application
          </Button>
        </Link>
      </Container>
    </div>
  );
};

export default LandingPage;