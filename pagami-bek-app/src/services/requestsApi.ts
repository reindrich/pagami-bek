import api from './api';

// Types
export interface Participant {
  id: string;
  phoneNumber: string;
  amount: number;
  status: 'pending' | 'paid' | 'declined';
  paidAt: string | null;
  displayName?: string | null;
}

export interface PaymentRequest {
  id: string;
  amount: number;
  currency: 'AWG' | 'USD';
  description: string | null;
  status: 'pending' | 'paid' | 'cancelled' | 'expired';
  shareUrl: string;
  shareCode: string;
  isBillSplit: boolean;
  participants: Participant[];
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  creator?: {
    id: string;
    displayName: string | null;
    phoneNumber: string;
  };
}

export interface CreateRequestInput {
  amount: number;
  currency: 'AWG' | 'USD';
  description?: string;
  participants?: {
    phoneNumber: string;
    amount?: number;
  }[];
  splitType?: 'equal' | 'custom';
}

export interface RequestListResponse {
  requests: PaymentRequest[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ShareInfo {
  shareUrl: string;
  shareCode: string;
  message: {
    whatsapp: string;
    sms: string;
  };
}

export interface RequestStats {
  totalRequests: number;
  pendingAmount: number;
  paidAmount: number;
  pendingCount: number;
  paidCount: number;
}

// API Service
export const requestsApi = {
  // Create a new payment request
  async create(data: CreateRequestInput): Promise<PaymentRequest> {
    const response = await api.post('/requests', data);
    return response.data;
  },

  // List my created requests
  async getMyRequests(options?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<RequestListResponse> {
    const params = new URLSearchParams();
    if (options?.status) params.append('status', options.status);
    if (options?.page) params.append('page', options.page.toString());
    if (options?.limit) params.append('limit', options.limit.toString());
    
    const response = await api.get(`/requests?${params.toString()}`);
    return response.data;
  },

  // List requests I received
  async getReceivedRequests(options?: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<RequestListResponse> {
    const params = new URLSearchParams();
    if (options?.status) params.append('status', options.status);
    if (options?.page) params.append('page', options.page.toString());
    if (options?.limit) params.append('limit', options.limit.toString());
    
    const response = await api.get(`/requests/received?${params.toString()}`);
    return response.data;
  },

  // Get single request details
  async getRequest(id: string): Promise<PaymentRequest> {
    const response = await api.get(`/requests/${id}`);
    return response.data;
  },

  // Cancel a request
  async cancelRequest(id: string): Promise<PaymentRequest> {
    const response = await api.patch(`/requests/${id}`, { status: 'cancelled' });
    return response.data;
  },

  // Get share info
  async getShareInfo(id: string): Promise<ShareInfo> {
    const response = await api.get(`/requests/${id}/share`);
    return response.data;
  },

  // Send reminder
  async sendReminder(id: string, participantId?: string): Promise<{
    message: string;
    remindedCount: number;
  }> {
    const response = await api.post(`/requests/${id}/remind`, 
      participantId ? { participantId } : {}
    );
    return response.data;
  },

  // Mark as paid (for participants)
  async markAsPaid(id: string): Promise<PaymentRequest> {
    const response = await api.post(`/requests/${id}/pay`);
    return response.data;
  },

  // Get my stats
  async getStats(): Promise<RequestStats> {
    const response = await api.get('/requests/stats');
    return response.data;
  },

  // View public request by share code
  async getPublicRequest(shareCode: string): Promise<{
    id: string;
    amount: number;
    currency: 'AWG' | 'USD';
    description: string | null;
    status: string;
    creator: {
      displayName: string | null;
      phoneNumber: string;
    };
    expiresAt: string;
    createdAt: string;
  }> {
    const response = await api.get(`/p/${shareCode}`);
    return response.data;
  }
};
