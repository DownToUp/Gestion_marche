import axiosInstance from '../api/axiosConfig';

export const getAllProjets = () => {
    return axiosInstance.get('/api/projets');
};

export const createProjet = (data) => {
    return axiosInstance.post('/api/projets', data);
};

export const updateProjet = (id, data) => {
    return axiosInstance.put(`/api/projets/${id}`, data);
};

export const deleteProjet = (id) => {
    return axiosInstance.delete(`/api/projets/${id}`);
};