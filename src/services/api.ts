import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/authStore';
import Toast from 'react-native-toast-message';

// Standard WordPress API Namespace
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;

console.log('DEBUG ENVIRONMENT:', {
  API_BASE_URL: process.env.EXPO_PUBLIC_API_URL,
  RENTABUJA_API_KEY: process.env.EXPO_PUBLIC_RENTABUJA_API_KEY,
});

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Mock Nonce Generator for Mobile Device Security (normally fetched from WordPress REST handshake)
let cachedNonce: string | null = 'mock-handshake-nonce-token-1234';

export const setNonce = (nonce: string) => {
  cachedNonce = nonce;
};

// Request Interceptor: Injects Nonce & Authorization JWT Headers
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const isPublicEndpoint =
      config.url?.endsWith('/users/register') || config.url?.endsWith('/users/login');

    // Inject Nonce header required by WordPress callback verification (only if it is a real, non-mock nonce and not a public guest endpoint)
    if (cachedNonce && !cachedNonce.startsWith('mock-') && !isPublicEndpoint) {
      config.headers['X-WP-Nonce'] = cachedNonce;
    }

    // Inject Bearer Authentication Token securely loaded from Zustand / SecureStore
    const token = useAuthStore.getState().token;
    const user = useAuthStore.getState().user;
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    // Inject API Key header for custom WordPress backend verification
    config.headers['X-API-Key'] = process.env.EXPO_PUBLIC_RENTABUJA_API_KEY || '';

    // Inject User ID header required by custom WordPress backend permission callbacks
    if (user && user.id) {
      config.headers['X-User-ID'] = String(user.id);
    }

    // Log details of the login request specifically
    if (config.url?.endsWith('/users/login')) {
      console.log('📤 [API Request - Login Details Sent]:', {
        url: config.url,
        method: config.method?.toUpperCase(),
        headers: { ...config.headers },
        body: config.data,
      });
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response Interceptor: Centralized Error & Token Refresh Handling
api.interceptors.response.use(
  (response) => {
    console.log(
      `[API Success] ${response.config.method?.toUpperCase()} ${response.config.url} - Status: ${response.status}`,
      response.data,
    );
    // Sync any newly returned nonces or security tokens
    const responseNonce = response.headers['x-wp-nonce'];
    if (responseNonce) {
      setNonce(responseNonce);
    }
    return response;
  },
  async (error: AxiosError) => {
    console.log(
      `[API Error] ${error.config?.method?.toUpperCase()} ${error.config?.url} - Status: ${error.response?.status || 'No Response'}`,
      error.response?.data || error.message,
    );
    const originalRequest = error.config as any;

    if (!error.response) {
      Toast.show({
        type: 'error',
        text1: 'Network Error',
        text2: 'Failed to connect to the server. Please check your internet connection.',
      });
      return Promise.reject(error);
    }

    const { status, data } = error.response as { status: number; data: any };

    switch (status) {
      case 401:
        // Handle Unauthorized session expiration
        if (!originalRequest._retry) {
          originalRequest._retry = true;
          try {
            // In a production app, trigger token refresh endpoint:
            // const refreshResponse = await axios.post(`${API_BASE_URL}/users/refresh`, { token: ... });
            // useAuthStore.getState().login(refreshResponse.data.user, refreshResponse.data.token);
            // return api(originalRequest);
          } catch {
            // Refresh failed, prompt signout
            await useAuthStore.getState().logout();
            Toast.show({
              type: 'error',
              text1: 'Session Expired',
              text2: 'Your security session has expired. Please sign in again.',
            });
          }
        }
        break;

      case 403:
        Toast.show({
          type: 'error',
          text1: 'Access Forbidden',
          text2: data?.message || 'You do not have permission to perform this action.',
        });
        break;

      case 429:
        Toast.show({
          type: 'error',
          text1: 'Rate Limited',
          text2: 'Too many requests. Please slow down and try again shortly.',
        });
        break;

      case 500:
        Toast.show({
          type: 'error',
          text1: 'Server Error',
          text2: 'An unexpected error occurred on the server. Please try again later.',
        });
        break;

      default:
        Toast.show({
          type: 'error',
          text1: 'API Error',
          text2: data?.message || 'An error occurred during communication.',
        });
    }

    return Promise.reject(error);
  },
);
