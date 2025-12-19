import api from '../api/axiosConfig';

const API_URL = '/api/lots';

export const getLotsByMarche = (marcheId) => {
    return api.get(`${API_URL}/marche/${marcheId}`);
};

export const getLotArticles = (lotId) => {
    return api.get(`${API_URL}/${lotId}/articles`);
};

export const createLot = (data) => {
    return api.post(API_URL, data);
};

export const saveLotArticles = (lotId, articles) => {
    return api.post(`${API_URL}/${lotId}/articles`, { articles });
};

export const getAvailableBeneficiaries = () => {
    return api.get(`${API_URL}/available-beneficiaries`);
};

export const getAllLots = (params = {}) => {
    const queryString = new URLSearchParams(params).toString();
    return api.get(`${API_URL}${queryString ? `?${queryString}` : ''}`);
};

export const getLotBeneficiaries = (lotId) => {
    return api.get(`${API_URL}/${lotId}/beneficiaries`);
};

export const saveLotBeneficiaries = (lotId, beneficiaries) => {
    return api.post(`${API_URL}/${lotId}/beneficiaries`, { beneficiaries });
};

export default {
    getLotsByMarche,
    getLotArticles,
    createLot,
    saveLotArticles,
    getAvailableBeneficiaries,
    getAllLots,
    getLotBeneficiaries,
    saveLotBeneficiaries
};
