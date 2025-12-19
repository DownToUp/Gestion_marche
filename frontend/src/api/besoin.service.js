import axiosInstance from './axiosConfig';

const API_URL = '/besoins';

const getBesoinStatus = (codbeni, codart) => {
    return axiosInstance.get(`${API_URL}/status/${codbeni}/${codart}`);
};

const besoinService = {
    getBesoinStatus,
};

export default besoinService;
