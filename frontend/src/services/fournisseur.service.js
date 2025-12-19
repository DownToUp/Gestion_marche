import axiosInstance from '../api/axiosConfig';

export const getAllFournisseurs = (params) => {
    return axiosInstance.get('/api/fournisseurs', { params });
};

export const getFournisseurById = (id) => {
    return axiosInstance.get(`/api/fournisseurs/${id}`);
};

export const createFournisseur = (data) => {
    return axiosInstance.post('/api/fournisseurs', data);
};

export const updateFournisseur = (id, data) => {
    return axiosInstance.put(`/api/fournisseurs/${id}`, data);
};

export const deleteFournisseur = (id) => {
    return axiosInstance.delete(`/api/fournisseurs/${id}`);
};
