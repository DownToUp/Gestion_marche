import axiosInstance from './axiosConfig';

const marcheService = {
    // Get all marches with filters
    getMarches: (filters) => {
        return axiosInstance.get('/api/marches', { params: filters });
    },

    // Get marche by ID
    getMarcheById: (id) => {
        return axiosInstance.get(`/api/marches/${id}`);
    },

    // Create marche
    createMarche: (data) => {
        return axiosInstance.post('/api/marches', data);
    },

    // Update marche
    updateMarche: (id, data) => {
        return axiosInstance.put(`/api/marches/${id}`, data);
    },

    // Delete marche
    deleteMarche: (id) => {
        return axiosInstance.delete(`/api/marches/${id}`);
    },

    // Get articles of marche
    getMarcheArticles: (id) => {
        return axiosInstance.get(`/api/marches/${id}/articles`);
    },

    // Get available articles for marche (from its famille)
    getAvailableArticlesForMarche: (id) => {
        return axiosInstance.get(`/api/marches/${id}/articles/available`);
    },

    // Add article to marche
    addArticleToMarche: (id, data) => {
        return axiosInstance.post(`/api/marches/${id}/articles`, data);
    },

    // Update article in marche
    updateMarcheArticle: (marcheId, articleId, data) => {
        return axiosInstance.put(`/api/marches/${marcheId}/articles/${articleId}`, data);
    },

    // Delete article from marche
    deleteArticleFromMarche: (marcheId, articleId) => {
        return axiosInstance.delete(`/api/marches/${marcheId}/articles/${articleId}`);
    }
};

export default marcheService;
