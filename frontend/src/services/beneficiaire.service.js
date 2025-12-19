import axiosInstance from '../api/axiosConfig';

export const getAllBeneficiaires = (params) => {
    return axiosInstance.get('/api/beneficiaires', { params });
};

export const getBeneficiaireById = (id) => {
    return axiosInstance.get(`/api/beneficiaires/${id}`);
};

export const createBeneficiaire = (data) => {
    return axiosInstance.post('/api/beneficiaires', data);
};

export const updateBeneficiaire = (id, data) => {
    return axiosInstance.put(`/api/beneficiaires/${id}`, data);
};

export const deleteBeneficiaire = (id) => {
    return axiosInstance.delete(`/api/beneficiaires/${id}`);
};
