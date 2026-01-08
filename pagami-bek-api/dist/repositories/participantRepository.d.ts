export interface PaymentParticipant {
    id: string;
    request_id: string;
    user_id: string | null;
    phone_number: string;
    amount: number;
    status: 'pending' | 'paid' | 'declined';
    paid_at: Date | null;
    reminder_sent_at: Date | null;
    reminder_count: number;
    created_at: Date;
    updated_at: Date;
}
export interface CreateParticipantInput {
    requestId: string;
    userId?: string;
    phoneNumber: string;
    amount: number;
}
export declare const participantRepository: {
    create(input: CreateParticipantInput): Promise<PaymentParticipant>;
    createMany(inputs: CreateParticipantInput[]): Promise<PaymentParticipant[]>;
    findById(id: string): Promise<PaymentParticipant | null>;
    findByRequestId(requestId: string): Promise<PaymentParticipant[]>;
    findByPhoneNumber(phoneNumber: string): Promise<PaymentParticipant[]>;
    findByUserId(userId: string): Promise<PaymentParticipant[]>;
    updateStatus(id: string, status: PaymentParticipant["status"]): Promise<PaymentParticipant | null>;
    markAsPaid(id: string): Promise<PaymentParticipant | null>;
    updateReminderSent(id: string): Promise<PaymentParticipant | null>;
    linkUserToParticipant(phoneNumber: string, userId: string): Promise<number>;
    countByRequestStatus(requestId: string): Promise<{
        total: number;
        pending: number;
        paid: number;
        declined: number;
    }>;
    canSendReminder(id: string): Promise<boolean>;
};
//# sourceMappingURL=participantRepository.d.ts.map