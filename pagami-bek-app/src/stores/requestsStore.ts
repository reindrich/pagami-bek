import { create } from 'zustand';
import { requestsApi, PaymentRequest, RequestStats, CreateRequestInput } from '../services/requestsApi';

interface RequestsState {
  // Sent requests
  sentRequests: PaymentRequest[];
  sentPagination: {
    page: number;
    total: number;
    totalPages: number;
  };
  sentStatus: 'idle' | 'loading' | 'error';
  
  // Received requests
  receivedRequests: PaymentRequest[];
  receivedPagination: {
    page: number;
    total: number;
    totalPages: number;
  };
  receivedStatus: 'idle' | 'loading' | 'error';
  
  // Stats
  stats: RequestStats | null;
  
  // Current request being viewed
  currentRequest: PaymentRequest | null;
  currentRequestStatus: 'idle' | 'loading' | 'error';
  
  // Actions
  fetchSentRequests: (options?: { status?: string; page?: number; refresh?: boolean }) => Promise<void>;
  fetchReceivedRequests: (options?: { status?: string; page?: number; refresh?: boolean }) => Promise<void>;
  fetchRequest: (id: string) => Promise<void>;
  createRequest: (data: CreateRequestInput) => Promise<PaymentRequest>;
  cancelRequest: (id: string) => Promise<void>;
  sendReminder: (requestId: string, participantId?: string) => Promise<void>;
  markAsPaid: (requestId: string) => Promise<void>;
  fetchStats: () => Promise<void>;
  clearCurrentRequest: () => void;
}

export const useRequestsStore = create<RequestsState>((set, get) => ({
  // Initial state
  sentRequests: [],
  sentPagination: { page: 1, total: 0, totalPages: 0 },
  sentStatus: 'idle',
  
  receivedRequests: [],
  receivedPagination: { page: 1, total: 0, totalPages: 0 },
  receivedStatus: 'idle',
  
  stats: null,
  currentRequest: null,
  currentRequestStatus: 'idle',

  // Fetch sent requests
  fetchSentRequests: async (options) => {
    const { refresh = false, page = 1, status } = options || {};
    set({ sentStatus: 'loading' });
    
    try {
      const response = await requestsApi.getMyRequests({ page, status, limit: 20 });
      
      if (refresh || page === 1) {
        set({ 
          sentRequests: response.requests,
          sentPagination: response.pagination,
          sentStatus: 'idle'
        });
      } else {
        // Append for pagination
        set(state => ({ 
          sentRequests: [...state.sentRequests, ...response.requests],
          sentPagination: response.pagination,
          sentStatus: 'idle'
        }));
      }
    } catch (error) {
      console.error('Failed to fetch sent requests:', error);
      set({ sentStatus: 'error' });
    }
  },

  // Fetch received requests
  fetchReceivedRequests: async (options) => {
    const { refresh = false, page = 1, status } = options || {};
    set({ receivedStatus: 'loading' });
    
    try {
      const response = await requestsApi.getReceivedRequests({ page, status, limit: 20 });
      
      if (refresh || page === 1) {
        set({ 
          receivedRequests: response.requests,
          receivedPagination: response.pagination,
          receivedStatus: 'idle'
        });
      } else {
        set(state => ({ 
          receivedRequests: [...state.receivedRequests, ...response.requests],
          receivedPagination: response.pagination,
          receivedStatus: 'idle'
        }));
      }
    } catch (error) {
      console.error('Failed to fetch received requests:', error);
      set({ receivedStatus: 'error' });
    }
  },

  // Fetch single request
  fetchRequest: async (id: string) => {
    set({ currentRequestStatus: 'loading' });
    
    try {
      const request = await requestsApi.getRequest(id);
      set({ currentRequest: request, currentRequestStatus: 'idle' });
    } catch (error) {
      console.error('Failed to fetch request:', error);
      set({ currentRequestStatus: 'error' });
    }
  },

  // Create new request
  createRequest: async (data: CreateRequestInput) => {
    const request = await requestsApi.create(data);
    
    // Add to sent requests at the beginning
    set(state => ({
      sentRequests: [request, ...state.sentRequests],
      sentPagination: {
        ...state.sentPagination,
        total: state.sentPagination.total + 1
      }
    }));
    
    return request;
  },

  // Cancel request
  cancelRequest: async (id: string) => {
    await requestsApi.cancelRequest(id);
    
    // Update in local state
    set(state => ({
      sentRequests: state.sentRequests.map(r => 
        r.id === id ? { ...r, status: 'cancelled' as const } : r
      ),
      currentRequest: state.currentRequest?.id === id 
        ? { ...state.currentRequest, status: 'cancelled' as const }
        : state.currentRequest
    }));
  },

  // Send reminder
  sendReminder: async (requestId: string, participantId?: string) => {
    await requestsApi.sendReminder(requestId, participantId);
  },

  // Mark as paid
  markAsPaid: async (requestId: string) => {
    const updated = await requestsApi.markAsPaid(requestId);
    
    // Update in local state
    set(state => ({
      receivedRequests: state.receivedRequests.map(r => 
        r.id === requestId ? updated : r
      ),
      currentRequest: state.currentRequest?.id === requestId 
        ? updated
        : state.currentRequest
    }));
  },

  // Fetch stats
  fetchStats: async () => {
    try {
      const stats = await requestsApi.getStats();
      set({ stats });
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  },

  // Clear current request
  clearCurrentRequest: () => {
    set({ currentRequest: null, currentRequestStatus: 'idle' });
  }
}));
