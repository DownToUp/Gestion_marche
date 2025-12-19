import React, { useState } from 'react';
import axios from 'axios';

const CreateOrderModal = ({ isOpen, onClose, articlesDisponibles, docId, onOrderCreated }) => {
  const [orderArticles, setOrderArticles] = useState([]);
  const [reference, setReference] = useState('');
  const [observation, setObservation] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleArticleChange = (codart, quantite) => {
    const quantiteNum = parseFloat(quantite) || 0;
    const articleExistant = articlesDisponibles.find(a => a.codart === codart);
    const quantiteRestante = articleExistant.quantite_totale - articleExistant.quantite_commandee;

    if (quantiteNum > quantiteRestante) {
      // Optionally provide feedback to the user
      console.warn(`La quantité pour ${codart} dépasse le reste disponible.`);
    }

    const existingIndex = orderArticles.findIndex(a => a.codart === codart);

    if (existingIndex > -1) {
      const updatedArticles = [...orderArticles];
      if (quantiteNum > 0) {
        updatedArticles[existingIndex].quantite = quantiteNum;
      } else {
        updatedArticles.splice(existingIndex, 1); // Remove if quantity is 0
      }
      setOrderArticles(updatedArticles);
    } else if (quantiteNum > 0) {
      setOrderArticles([...orderArticles, { codart, quantite: quantiteNum }]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');

    if (orderArticles.length === 0) {
      setError('Veuillez sélectionner au moins un article.');
      setIsSubmitting(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const payload = {
        doc_id: docId,
        datcommande: new Date().toISOString().split('T')[0], // Today's date
        reference,
        observation,
        articles: orderArticles,
      };

      await axios.post('http://localhost:5000/commandes', payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      onOrderCreated(); // Notify parent to refresh and close modal

    } catch (err) {
      setError(err.response?.data?.error || 'Une erreur est survenue.');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Créer un Ordre de Livraison</h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          <div className="modal-body">
            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label htmlFor="reference" className="form-label">Référence de l'ordre</label>
                <input type="text" id="reference" className="form-control" value={reference} onChange={e => setReference(e.target.value)} />
              </div>
              
              <h5>Articles à commander</h5>
              {articlesDisponibles.map(art => {
                const quantiteRestante = art.quantite_totale - art.quantite_commandee;
                if (quantiteRestante <= 0) return null; // Don't show articles with no quantity left

                return (
                  <div key={art.codart} className="row mb-2 align-items-center">
                    <div className="col-md-6">{art.article_nom} ({art.codart})</div>
                    <div className="col-md-3">
                      <input 
                        type="number" 
                        className="form-control"
                        placeholder={`Max: ${quantiteRestante}`}
                        max={quantiteRestante}
                        min="0"
                        onChange={e => handleArticleChange(art.codart, e.target.value)}
                      />
                    </div>
                    <div className="col-md-3"><small>Restant: {quantiteRestante}</small></div>
                  </div>
                );
              })}

              <div className="mb-3">
                <label htmlFor="observation" className="form-label">Observation</label>
                <textarea id="observation" className="form-control" value={observation} onChange={e => setObservation(e.target.value)}></textarea>
              </div>

              {error && <div className="alert alert-danger">{error}</div>}

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={onClose}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? 'Création...' : 'Créer l\'ordre'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateOrderModal;