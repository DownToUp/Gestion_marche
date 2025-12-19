import React from 'react';
import { NavLink } from 'react-router-dom';

const Sidebar = () => {
  return (
    <nav id="sidebar" className="bg-light">
      <div className="sidebar-header">
        <h3>Gestion Marchés</h3>
      </div>

      <ul className="list-unstyled components">
        <p>Navigation</p>

        {/* Dashboard */}
        <li>
          <NavLink to="/dashboard">📊 Tableau de Bord</NavLink>
        </li>

        {/* Marchés & BCM */}
        <li>
          <a href="#marchesBcmSubmenu" data-bs-toggle="collapse" aria-expanded="false" className="dropdown-toggle">
            📈 Marchés & BCM
          </a>
          <ul className="collapse list-unstyled" id="marchesBcmSubmenu">
            <li><NavLink to="/marches">📈 Marchés</NavLink></li>
            <li>
              <a href="#commandesSubmenu" data-bs-toggle="collapse" aria-expanded="false" className="dropdown-toggle">
                📝 Commandes
              </a>
              <ul className="collapse list-unstyled ms-3" id="commandesSubmenu">
                <li><NavLink to="/commandes">📋 Liste des Commandes</NavLink></li>
                <li><NavLink to="/pv-reception">📦 PV de Réception</NavLink></li>
                <li><NavLink to="/livraison-projet">🚚 Livraison pour Projet</NavLink></li>
              </ul>
            </li>
          </ul>
        </li>

        {/* Données de Base */}
        <li>
          <a href="#baseSubmenu" data-bs-toggle="collapse" aria-expanded="false" className="dropdown-toggle">
            📂 Données de Base
          </a>
          <ul className="collapse list-unstyled" id="baseSubmenu">
            <li><NavLink to="/fournisseurs-list">👤 Fournisseurs</NavLink></li>
            <li><NavLink to="/familles-crud">📦 Familles</NavLink></li>
            <li><NavLink to="/beneficiaires">🏢 Bénéficiaires</NavLink></li>
            <li><NavLink to="/articles-crud">📝 Articles</NavLink></li>
            <li><NavLink to="/projets">🏗️ Projets</NavLink></li>
          </ul>
        </li>

        {/* Reporting */}
        <li>
          <NavLink to="/reporting">📊 Rapports</NavLink>
        </li>

        {/* Administration */}
        <li>
          <a href="#adminSubmenu" data-bs-toggle="collapse" aria-expanded="false" className="dropdown-toggle">
            ⚙️ Administration
          </a>
          <ul className="collapse list-unstyled" id="adminSubmenu">
            <li><NavLink to="/admin">Gestion des Rôles</NavLink></li>
            <li><NavLink to="/admin/logs">📋 Logs d'activité</NavLink></li>
          </ul>
        </li>
      </ul>
    </nav>
  );
};

export default Sidebar;