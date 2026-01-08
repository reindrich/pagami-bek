export interface CreateRequestBody {
    amount: number;
    currency: 'AWG' | 'USD';
    description?: string;
    participants?: {
        phoneNumber: string;
        amount?: number;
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
export declare const AMOUNT_LIMITS: {
    AWG: {
        min: number;
        max: number;
    };
    USD: {
        min: number;
        max: number;
    };
};
export declare const RATE_LIMITS: {
    createRequest: {
        maxRequests: number;
        windowSeconds: number;
    };
    sendReminder: {
        maxRequests: number;
        windowSeconds: number;
    };
};
//# sourceMappingURL=requests.d.ts.map