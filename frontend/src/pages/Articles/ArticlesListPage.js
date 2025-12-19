import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const ArticlesListPage = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchArticles = async () => {
      setLoading(true);
      setError('');
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          setError("Vous n'êtes pas authentifié.");
          setLoading(false);
          return;
        }

        const response = await axios.get('http://localhost:5000/articles', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setArticles(response.data);
      } catch (err) {
        setError("Erreur lors de la récupération des articles.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchArticles();
  }, []);

  return (
    <div className="container mt-4">
      <h2>Liste des Articles</h2>

      {/* Add filter and search inputs here if needed */}

      {loading && <p>Chargement...</p>}
      {error && <div className="alert alert-danger">{error}</div>}
      
      {!loading && !error && (
        <table className="table table-striped table-hover">
          <thead>
            <tr>
              <th>Code Article</th>
              <th>Désignation</th>
              <th>Prix Unitaire</th>
              <th>Famille</th>
              <th>Unité</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {articles.map((article) => (
              <tr key={article.codart}>
                <td>{article.codart}</td>
                <td>{article.designation}</td>
                <td>{article.pu}</td>
                <td>{article.famille}</td>
                <td>{article.unite_designation}</td>
                <td>
                  <Link to={`/articles/${article.codart}`} className="btn btn-sm btn-primary">
                    Détails
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default ArticlesListPage;
