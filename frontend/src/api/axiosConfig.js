import axios from 'axios';

const instance = axios.create({
  baseURL: 'http://localhost:5000', // Backend API on port 5000
  timeout: 10000, // Optional: timeout after 10 seconds
  headers: {
    'Content-Type': 'application/json',
  }
});

// You can also add an interceptor to include the auth token in every request
instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle authentication errors
instance.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      // Token is invalid or expired, clear it and redirect to login
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default instance;
