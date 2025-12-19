import axiosInstance from '../api/axiosConfig';

export const getAllFamilles = (params) => {
    return axiosInstance.get('/api/familles', { params });
};

export const getFamilleById = (id) => {
    return axiosInstance.get(`/api/familles/${id}`);
};

export const createFamille = (data) => {
    return axiosInstance.post('/api/familles', data);
};

export const updateFamille = (id, data) => {
    return axiosInstance.put(`/api/familles/${id}`, data);
};

export const deleteFamille = (id) => {
    return axiosInstance.delete(`/api/familles/${id}`);
};
