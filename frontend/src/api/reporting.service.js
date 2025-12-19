import axios from './axiosConfig';

const getReporting = async () => {
    const response = await axios.get('/api/reporting');
    return response.data;
};

export default { getReporting };
