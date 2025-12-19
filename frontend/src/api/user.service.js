import axiosInstance from './axiosConfig';

const userService = {
    // Get current user info
    getCurrentUser: () => {
        return axiosInstance.get('/api/users/me');
    },

    // Upload avatar
    uploadAvatar: (file) => {
        const formData = new FormData();
        formData.append('avatar', file);
        return axiosInstance.post('/api/users/avatar', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
    },

    // Get all users
    getAllUsers: () => {
        return axiosInstance.get('/api/users');
    }
};

export default userService;
