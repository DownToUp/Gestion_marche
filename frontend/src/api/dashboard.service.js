import axiosInstance from './axiosConfig';

const API_URL = '/api/dashboard';

const getDashboardStats = () => {
    return axiosInstance.get(`${API_URL}/stats`);
};

const dashboardService = {
    getDashboardStats,
};

export default dashboardService;
