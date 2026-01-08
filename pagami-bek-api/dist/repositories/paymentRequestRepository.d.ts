export interface PaymentRequest {
    id: string;
    creator_id: string;
    amount: number;
    currency: 'AWG' | 'USD';
    description: string | null;
    status: 'pending' | 'paid' | 'cancelled' | 'expired';
    share_code: string;
    is_bill_split: boolean;
    expires_at: Date;
    created_at: Date;
    updated_at: Date;
}
export interface CreatePaymentRequestInput {
    creatorId: string;
    amount: number;
    currency: 'AWG' | 'USD';
    description?: string;
    isBillSplit?: boolean;
    expiresInDays?: number;
}
export declare const paymentRequestRepository: {
    create(input: CreatePaymentRequestInput): Promise<PaymentRequest>;
    findById(id: string): Promise<PaymentRequest | null>;
    findByShareCode(shareCode: string): Promise<PaymentRequest | null>;
    findByCreator(creatorId: string, options?: {
        status?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        requests: PaymentRequest[];
        total: number;
    }>;
    findReceivedByUser(userId: string, phoneNumber: string, options?: {
        status?: string;
        page?: number;
        limit?: number;
    }): Promise<{
        requests: (PaymentRequest & {
            participant_amount: number;
            participant_status: string;
        })[];
        total: number;
    }>;
    updateStatus(id: string, status: PaymentRequest["status"]): Promise<PaymentRequest | null>;
    updateDescription(id: string, description: string): Promise<PaymentRequest | null>;
    expireOldRequests(): Promise<number>;
    getStats(creatorId: string): Promise<{
        totalRequests: number;
        pendingAmount: number;
        paidAmount: number;
        pendingCount: number;
        paidCount: number;
    }>;
};
//# sourceMappingURL=paymentRequestRepository.d.ts.map