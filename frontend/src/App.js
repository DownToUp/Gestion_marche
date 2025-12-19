import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import AppLayout from './components/layout/AppLayout';
import MarchesPage from './pages/Marches/MarchesPage';
import MarcheDetailPage from './pages/Marches/MarcheDetailPage';
import MarcheEditPage from './pages/Marches/MarcheEditPage';
import MarcheArticleManagement from './pages/Marches/MarcheArticleManagement';
import CreateMarcheFullPage from './pages/Marches/CreateMarcheFullPage';
import ArticlesListPage from './pages/Articles/ArticlesListPage';
import ArticleDetailPage from './pages/Articles/ArticleDetailPage';
import LoginPage from './pages/LoginPage';
import LandingPage from './pages/LandingPage';
import ProfilePage from './pages/ProfilePage';
import SystemDashboard from './pages/AdminDashboard';
import CommandesListPage from './pages/Commandes/CommandesListPage';
import CommandeCreatePage from './pages/Commandes/CommandeCreatePage';
import DashboardPage from './pages/DashboardPage';
import ProjetsListPage from './pages/Projets/ProjetsListPage';
import FamillesListPage from './pages/Familles/FamillesListPage';
import ReportingPage from './pages/Reporting/ReportingPage';
import AdminLogsPage from './pages/Admin/AdminLogsPage';

// CRUD Pages for Base Data
import FournisseursPage from './pages/Fournisseurs/FournisseursPage';
import FamillesPage from './pages/Familles/FamillesPage';
import BeneficiairesPage from './pages/Beneficiaires/BeneficiairesPage';
import ArticlesPage from './pages/Articles/ArticlesPage';
import UnitesPage from './pages/Unites/UnitesPage';
import AllocateBeneficiairesPage from './pages/Lots/AllocateBeneficiairesPage';
import AchatCreatePage from './pages/Achats/AchatCreatePage';
import AchatArticlesPage from './pages/Achats/AchatArticlesPage';
import CommandeCreatePageV2 from './pages/Commandes/CommandeCreatePageV2';
import ReceptionCreatePage from './pages/Receptions/ReceptionCreatePage';
import FicheLivraisonPage from './pages/Livraisons/FicheLivraisonPage';

function App() {
  // A simple check to see if the user is authenticated
  const isAuthenticated = !!localStorage.getItem('token');

  return (
    <Router>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" /> : <LoginPage />} />

        {/* Protected routes with AppLayout */}
        <Route
          element={isAuthenticated ? <AppLayout /> : <Navigate to="/login" />}
        >
          <Route path="dashboard" element={<DashboardPage />} />

          {/* Marchés */}
          <Route path="marches" element={<MarchesPage />} />
          <Route path="marches/new" element={<AchatCreatePage />} />
          <Route path="marches/create-full" element={<CreateMarcheFullPage />} />
          <Route path="marches/:id" element={<MarcheDetailPage />} />
          <Route path="marches/:id/edit" element={<MarcheEditPage />} />
          <Route path="marches/:id/articles" element={<MarcheArticleManagement />} />
          
          {/* Commandes */}
          <Route path="marches/:id/commandes/new" element={<CommandeCreatePageV2 />} />
          
          {/* Réceptions */}
          <Route path="marches/:id/receptions/new" element={<ReceptionCreatePage />} />
          
          {/* Livraisons */}
          <Route path="livraisons/:id" element={<FicheLivraisonPage />} />
          <Route path="marches/:id/livraisons" element={<FicheLivraisonPage />} />

          {/* Gestion CRUD - Données de Base */}
          <Route path="fournisseurs-list" element={<FournisseursPage />} />
          <Route path="familles-crud" element={<FamillesPage />} />
          <Route path="beneficiaires" element={<BeneficiairesPage />} />
          <Route path="articles-crud" element={<ArticlesPage />} />
          <Route path="unites" element={<UnitesPage />} />
          <Route path="lots/:idLot/allocate" element={<AllocateBeneficiairesPage />} />

          {/* Articles (ancien) */}
          <Route path="articles" element={<ArticlesListPage />} />
          <Route path="articles/:codart" element={<ArticleDetailPage />} />

          {/* Commandes et Projets */}
          <Route path="commandes" element={<CommandesListPage />} />
          <Route path="commandes/new" element={<CommandeCreatePage />} />
          <Route path="projets" element={<ProjetsListPage />} />
          <Route path="familles" element={<FamillesListPage />} />

          {/* User & Admin */}
          <Route path="profile" element={<ProfilePage />} />
          <Route path="admin" element={<SystemDashboard />} />
          <Route path="admin/logs" element={<AdminLogsPage />} />
          <Route path="reporting" element={<ReportingPage />} />

          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;