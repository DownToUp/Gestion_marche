import axiosInstance from './axiosConfig';

const notificationService = {
    // Get all notifications for current user
    getNotifications: () => {
        return axiosInstance.get('/api/notifications');
    },

    // Get unread notification count
    getUnreadCount: () => {
        return axiosInstance.get('/api/notifications/unread-count');
    },

    // Mark a notification as read
    markAsRead: (id) => {
        return axiosInstance.patch(`/api/notifications/${id}/read`);
    },

    // Mark all notifications as read
    markAllAsRead: () => {
        return axiosInstance.patch('/api/notifications/read-all');
    }
};

export default notificationService;
