import axiosInstance from '../api/axiosConfig';

export const getAllArticles = (params) => {
    return axiosInstance.get('/api/articles', { params });
};

export const getArticleById = (id) => {
    return axiosInstance.get(`/api/articles/${id}`);
};

export const createArticle = (data) => {
    return axiosInstance.post('/api/articles', data);
};

export const updateArticle = (id, data) => {
    return axiosInstance.put(`/api/articles/${id}`, data);
};

export const deleteArticle = (id) => {
    return axiosInstance.delete(`/api/articles/${id}`);
};
