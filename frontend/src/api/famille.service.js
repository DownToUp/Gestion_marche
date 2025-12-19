import axiosInstance from './axiosConfig';

const API_URL = '/familles';

const getAllFamilles = () => {
    return axiosInstance.get(API_URL);
};

const createFamille = (data) => {
    return axiosInstance.post(API_URL, data);
};

const updateFamille = (id, data) => {
    return axiosInstance.put(`${API_URL}/${id}`, data);
};

const deleteFamille = (id) => {
    return axiosInstance.delete(`${API_URL}/${id}`);
};

const familleService = {
    getAllFamilles,
    createFamille,
    updateFamille,
    deleteFamille
};

export default familleService;
