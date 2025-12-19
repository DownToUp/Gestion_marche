import axiosInstance from './axiosConfig';

const adminService = {
    // Get activity logs with filters and pagination
    getLogs: (filters) => {
        return axiosInstance.get('/api/admin/logs', { params: filters });
    },

    // Download logs as CSV
    downloadLogs: (filters) => {
        return axiosInstance.get('/api/admin/logs/download', {
            params: { ...filters, format: 'csv' },
            responseType: 'blob'
        });
    },

    // Get activity statistics
    getStats: () => {
        return axiosInstance.get('/api/admin/stats');
    }
};

export default adminService;
