import api from '../api/axiosConfig';

const API_URL = '/api/livraisons';

/**
 * Générer une fiche de livraison PDF
 * @param {number} id_reception - ID de la réception
 * @returns {Promise} - Response avec PDF blob
 */
export const generateFicheLivraison = async (id_reception) => {
    const response = await api.get(`${API_URL}/${id_reception}/fiche`, {
        responseType: 'blob'
    });
    
    // Créer un lien de téléchargement
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `fiche_livraison_${id_reception}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    
    return response;
};

/**
 * Récupérer les détails d'une fiche de livraison
 * @param {number} id - ID de la fiche ou de la réception
 * @returns {Promise}
 */
export const getFicheLivraison = (id) => {
    return api.get(`${API_URL}/${id}`);
};

/**
 * Ouvrir la fiche de livraison dans un nouvel onglet
 * @param {number} id_reception - ID de la réception
 */
export const openFicheLivraison = (id_reception) => {
    const url = `${api.defaults.baseURL}${API_URL}/${id_reception}/fiche`;
    window.open(url, '_blank');
};

export default {
    generateFicheLivraison,
    getFicheLivraison,
    openFicheLivraison
};

