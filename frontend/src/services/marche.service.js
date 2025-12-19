import axios from '../api/axiosConfig';

// Existing methods
export const getAllMarches = async (params = {}) => {
    return axios.get('/api/marches', { params });
};

export const getMarcheById = async (id) => {
    return axios.get(`/api/marches/${id}`);
};

export const createMarche = async (marcheData) => {
    return axios.post('/api/marches', marcheData);
};

export const updateMarche = async (id, marcheData) => {
    return axios.put(`/api/marches/${id}`, marcheData);
};

export const deleteMarche = async (id) => {
    return axios.delete(`/api/marches/${id}`);
};

// Article management methods
export const getMarcheArticles = async (id) => {
    return axios.get(`/api/marches/${id}/articles`);
};

export const getAvailableArticlesForMarche = async (id) => {
    return axios.get(`/api/marches/${id}/available-articles`);
};

export const addArticleToMarche = async (id, articleData) => {
    return axios.post(`/api/marches/${id}/articles`, articleData);
};

export const updateMarcheArticle = async (id, articleId, articleData) => {
    return axios.put(`/api/marches/${id}/articles/${articleId}`, articleData);
};

export const deleteArticleFromMarche = async (id, articleId) => {
    return axios.delete(`/api/marches/${id}/articles/${articleId}`);
};

// Lot management methods
export const getMarcheFullDetail = async (id) => {
    return axios.get(`/api/marches/${id}/detail`);
};

export const getMarcheBcmArticles = async (id) => {
    return axios.get(`/api/marches/${id}/articles-bcm`);
};

export const getBeneficiairesByLot = async (id, idLot) => {
    return axios.get(`/api/marches/${id}/lots/${idLot}/beneficiaires`);
};

export const getArticlesByLotAndBeneficiaire = async (id, idLot, codbeni) => {
    return axios.get(`/api/marches/${id}/lots/${idLot}/beneficiaires/${codbeni}/articles`);
};

export const addArticleToLot = async (id, lotData) => {
    return axios.post(`/api/marches/${id}/lots/articles`, lotData);
};

export const allocateArticleToBeneficiaries = async (id, allocationData) => {
    return axios.post(`/api/marches/${id}/lots/articles/allocate`, allocationData);
};

// Report methods
export const getMarcheReportData = async (id) => {
    return axios.get(`/api/marches/${id}/report`);
};

// Familles and Fournisseurs
export const getFamilles = async () => {
    return axios.get('/api/familles');
};

export const getFournisseurs = async () => {
    return axios.get('/api/fournisseurs');
};