import api from '../api/axiosConfig';

const API_URL = '/api/receptions';

export const getReceptionsByMarche = (marcheId) => {
    return api.get(`${API_URL}/marche/${marcheId}`);
};

export const createReception = (data) => {
    return api.post(API_URL, data);
};

export const getReceptionDetail = (id) => {
    return api.get(`${API_URL}/${id}`);
};

export default {
    getReceptionsByMarche,
    createReception,
    getReceptionDetail
};
