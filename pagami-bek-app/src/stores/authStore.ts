import { create } from 'zustand';
import { authApi, setTokens, clearTokens, getAccessToken, getRefreshToken } from '../services/api';

interface User {
  id?: string;
  phoneNumber: string;
  displayName?: string;
  language?: string;
}

interface AuthState {
  // State
  isLoading: boolean;
  isAuthenticated: boolean;
  user: User | null;
  tempToken: string | null;
  requiresPin: boolean;
  isNewUser: boolean;
  error: string | null;
  
  // Actions
  requestOtp: (phoneNumber: string) => Promise<boolean>;
  verifyOtp: (phoneNumber: string, code: string) => Promise<boolean>;
  setPin: (pin: string) => Promise<boolean>;
  verifyPin: (pin: string) => Promise<boolean>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<boolean>;
  clearError: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  // Initial state
  isLoading: true,
  isAuthenticated: false,
  user: null,
  tempToken: null,
  requiresPin: false,
  isNewUser: false,
  error: null,
  
  // Request OTP
  requestOtp: async (phoneNumber: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.requestOtp(phoneNumber);
      set({ 
        isLoading: false,
        user: { phoneNumber },
      });
      return response.success;
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Failed to send OTP';
      set({ isLoading: false, error: errorMessage });
      return false;
    }
  },
  
  // Verify OTP
  verifyOtp: async (phoneNumber: string, code: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.verifyOtp(phoneNumber, code);
      set({
        isLoading: false,
        tempToken: response.tempToken,
        requiresPin: response.requiresPin,
        isNewUser: response.isNewUser,
        user: { phoneNumber },
      });
      return response.success;
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Invalid verification code';
      set({ isLoading: false, error: errorMessage });
      return false;
    }
  },
  
  // Set PIN (new users)
  setPin: async (pin: string) => {
    const { tempToken } = get();
    if (!tempToken) {
      set({ error: 'Session expired. Please try again.' });
      return false;
    }
    
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.setPin(pin, tempToken);
      await setTokens(response.accessToken, response.refreshToken);
      set({
        isLoading: false,
        isAuthenticated: true,
        tempToken: null,
        requiresPin: false,
        isNewUser: false,
      });
      return true;
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Failed to set PIN';
      set({ isLoading: false, error: errorMessage });
      return false;
    }
  },
  
  // Verify PIN (returning users)
  verifyPin: async (pin: string) => {
    const { tempToken } = get();
    if (!tempToken) {
      set({ error: 'Session expired. Please try again.' });
      return false;
    }
    
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.verifyPin(pin, tempToken);
      await setTokens(response.accessToken, response.refreshToken);
      set({
        isLoading: false,
        isAuthenticated: true,
        tempToken: null,
        requiresPin: false,
      });
      return true;
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Invalid PIN';
      set({ isLoading: false, error: errorMessage });
      return false;
    }
  },
  
  // Logout
  logout: async () => {
    set({ isLoading: true });
    try {
      const refreshToken = await getRefreshToken();
      await authApi.logout(refreshToken || undefined);
    } catch (error) {
      // Ignore logout errors, clear local state anyway
    } finally {
      await clearTokens();
      set({
        isLoading: false,
        isAuthenticated: false,
        user: null,
        tempToken: null,
        requiresPin: false,
        isNewUser: false,
        error: null,
      });
    }
  },
  
  // Check if user is authenticated (on app start)
  checkAuth: async () => {
    set({ isLoading: true });
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        set({ isLoading: false, isAuthenticated: false });
        return false;
      }
      
      // Token exists, user is authenticated
      // In a real app, you'd validate the token or fetch user profile
      set({ isLoading: false, isAuthenticated: true });
      return true;
    } catch (error) {
      set({ isLoading: false, isAuthenticated: false });
      return false;
    }
  },
  
  // Clear error
  clearError: () => set({ error: null }),
  
  // Set loading
  setLoading: (loading: boolean) => set({ isLoading: loading }),
}));
