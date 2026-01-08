import axios, { AxiosInstance, AxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_URL } from '../config';

// Token storage keys
const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token storage functions
export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function setTokens(accessToken: string, refreshToken: string): Promise<void> {
  await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
}

export async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
}

// Request interceptor - add auth token
api.interceptors.request.use(
  async (config) => {
    const token = await getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config;
    
    // If 401 and not already retrying, try to refresh token
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !(originalRequest as any)._retry
    ) {
      (originalRequest as any)._retry = true;
      
      try {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token');
        }
        
        const response = await axios.post(`${API_URL}/auth/token/refresh`, {
          refreshToken,
        });
        
        const { accessToken } = response.data;
        await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
        
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed, clear tokens and redirect to login
        await clearTokens();
        // The auth store will handle redirect
        throw error;
      }
    }
    
    return Promise.reject(error);
  }
);

// API Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface OtpRequestResponse {
  success: boolean;
  message: string;
  expiresIn: number;
}

export interface OtpVerifyResponse {
  success: boolean;
  message: string;
  isNewUser: boolean;
  tempToken: string;
  requiresPin: boolean;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// Auth API functions
export const authApi = {
  // Request OTP
  requestOtp: async (phoneNumber: string): Promise<OtpRequestResponse> => {
    const response = await api.post('/auth/otp/request', { phoneNumber });
    return response.data;
  },
  
  // Verify OTP
  verifyOtp: async (phoneNumber: string, code: string): Promise<OtpVerifyResponse> => {
    const response = await api.post('/auth/otp/verify', { phoneNumber, code });
    return response.data;
  },
  
  // Set PIN (new users)
  setPin: async (pin: string, tempToken: string): Promise<AuthResponse> => {
    const response = await api.post(
      '/auth/pin/set',
      { pin },
      { headers: { 'x-temp-token': tempToken } }
    );
    return response.data;
  },
  
  // Verify PIN (returning users)
  verifyPin: async (pin: string, tempToken: string): Promise<AuthResponse> => {
    const response = await api.post(
      '/auth/pin/verify',
      { pin },
      { headers: { 'x-temp-token': tempToken } }
    );
    return response.data;
  },
  
  // Refresh token
  refreshToken: async (refreshToken: string): Promise<{ success: boolean; accessToken: string }> => {
    const response = await api.post('/auth/token/refresh', { refreshToken });
    return response.data;
  },
  
  // Logout
  logout: async (refreshToken?: string): Promise<void> => {
    await api.post('/auth/logout', { refreshToken });
    await clearTokens();
  },
};

export default api;
