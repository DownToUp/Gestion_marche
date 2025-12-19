import axiosInstance from './axiosConfig';

const API_URL = '/api/commandes';

const getAllCommandes = () => {
    return axiosInstance.get(API_URL);
};

const getCommandeById = (id) => {
    return axiosInstance.get(`${API_URL}/${id}`);
};

const createCommande = (data) => {
    return axiosInstance.post(API_URL, data);
};

const deleteCommande = (id) => {
    return axiosInstance.delete(`${API_URL}/${id}`);
};

const commandeService = {
    getAllCommandes,
    getCommandeById,
    createCommande,
    deleteCommande,
};

export default commandeService;
