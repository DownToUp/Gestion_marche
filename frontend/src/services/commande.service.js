import api from '../api/axiosConfig';

const API_URL = '/api/commandes';

export const getCommandesByMarche = (marcheId) => {
    return api.get(`${API_URL}/marche/${marcheId}`);
};

export const getCommandesByLot = (lotId) => {
    return api.get(`${API_URL}/lot/${lotId}`);
};

export const getCommandesByBeneficiaire = (beneficiaireId) => {
    return api.get(`${API_URL}/beneficiaire/${beneficiaireId}`);
};

export const getCommandesByLotAndBeneficiaire = (lotId, beneficiaireId) => {
    return api.get(`${API_URL}/lot/${lotId}/beneficiaire/${beneficiaireId}`);
};

export const getCommandeById = (id) => {
    return api.get(`${API_URL}/${id}`);
};

export const createCommande = (data) => {
    return api.post(API_URL, data);
};

export const deleteCommande = (id) => {
    return api.delete(`${API_URL}/${id}`);
};

export default {
    getCommandesByMarche,
    getCommandesByLot,
    getCommandesByBeneficiaire,
    getCommandesByLotAndBeneficiaire,
    getCommandeById,
    createCommande,
    deleteCommande
};
