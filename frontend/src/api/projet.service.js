import axiosInstance from './axiosConfig';

const API_URL = '/api/projets';

const getAllProjets = () => {
    return axiosInstance.get(API_URL);
};

const createProjet = (data) => {
    return axiosInstance.post(API_URL, data);
};

const updateProjet = (id, data) => {
    return axiosInstance.put(`${API_URL}/${id}`, data);
};

const deleteProjet = (id) => {
    return axiosInstance.delete(`${API_URL}/${id}`);
};

const projetService = {
    getAllProjets,
    createProjet,
    updateProjet,
    deleteProjet
};

export default projetService;
