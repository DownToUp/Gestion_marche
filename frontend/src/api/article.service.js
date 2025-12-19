import axiosInstance from './axiosConfig';

const API_URL = '/api/articles';

const getAllArticles = () => {
    return axiosInstance.get(API_URL);
};

const getArticleById = (codart) => {
    return axiosInstance.get(`${API_URL}/${codart}`);
};

const articleService = {
    getAllArticles,
    getArticleById,
};

export default articleService;
