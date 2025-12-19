import axiosInstance from './axiosConfig';

// Note: Backend route mounted at /api/beneficiaires
const API_URL = '/api/beneficiaires';

const getAllBeneficiaires = () => {
    return axiosInstance.get(API_URL);
};

const beneficiaireService = {
    getAllBeneficiaires,
};

export default beneficiaireService;
