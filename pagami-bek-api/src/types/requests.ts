// Payment Request types

export interface CreateRequestBody {
  amount: number;
  currency: 'AWG' | 'USD';
  description?: string;
  participants?: {
    phoneNumber: string;
    amount?: number; // For custom split amounts
  }[];
  splitType?: 'equal' | 'custom';
}

export interface UpdateRequestBody {
  description?: string;
  status?: 'cancelled';
}

export interface RequestQueryParams {
  status?: 'pending' | 'paid' | 'cancelled' | 'expired';
  page?: number;
  limit?: number;
}

export interface PaymentRequestResponse {
  id: string;
  amount: number;
  currency: 'AWG' | 'USD';
  description: string | null;
  status: 'pending' | 'paid' | 'cancelled' | 'expired';
  shareUrl: string;
  shareCode: string;
  isBillSplit: boolean;
  participants: ParticipantResponse[];
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  creator?: {
    id: string;
    displayName: string | null;
    phoneNumber: string;
  };
}

export interface ParticipantResponse {
  id: string;
  phoneNumber: string;
  amount: number;
  status: 'pending' | 'paid' | 'declined';
  paidAt: string | null;
  displayName?: string | null;
}

export interface RequestListResponse {
  requests: PaymentRequestResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface RequestStatsResponse {
  totalRequests: number;
  pendingAmount: number;
  paidAmount: number;
  pendingCount: number;
  paidCount: number;
  currency: 'AWG' | 'USD';
}

export interface ShareResponse {
  shareUrl: string;
  shareCode: string;
  message: {
    whatsapp: string;
    sms: string;
  };
}

export interface PublicRequestResponse {
  id: string;
  amount: number;
  currency: 'AWG' | 'USD';
  description: string | null;
  status: 'pending' | 'paid' | 'cancelled' | 'expired';
  creator: {
    displayName: string | null;
    phoneNumber: string;
  };
  expiresAt: string;
  createdAt: string;
}

// Amount validation constants
export const AMOUNT_LIMITS = {
  AWG: { min: 1, max: 10000 },
  USD: { min: 0.50, max: 5600 }
};

// Rate limiting constants  
export const RATE_LIMITS = {
  createRequest: {
    maxRequests: 10,
    windowSeconds: 3600 // 10 requests per hour
  },
  sendReminder: {
    maxRequests: 5,
    windowSeconds: 86400 // 5 reminders per day
  }
};
