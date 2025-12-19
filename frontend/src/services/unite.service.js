import axiosInstance from '../api/axiosConfig';

export const getAllUnites = () => {
    return axiosInstance.get('/api/unites');
};

export const createUnite = (data) => {
    return axiosInstance.post('/api/unites', data);
};

export const updateUnite = (id, data) => {
    return axiosInstance.put(`/api/unites/${id}`, data);
};

export const deleteUnite = (id) => {
    return axiosInstance.delete(`/api/unites/${id}`);
};
