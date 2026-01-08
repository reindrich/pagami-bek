export interface PaymentEvent {
    id: string;
    request_id: string;
    participant_id: string | null;
    event_type: string;
    metadata: Record<string, any> | null;
    created_at: Date;
}
export type EventType = 'created' | 'shared' | 'viewed' | 'reminded' | 'paid' | 'cancelled' | 'expired';
export interface CreateEventInput {
    requestId: string;
    participantId?: string;
    eventType: EventType;
    metadata?: Record<string, any>;
}
export declare const paymentEventRepository: {
    create(input: CreateEventInput): Promise<PaymentEvent>;
    findByRequestId(requestId: string): Promise<PaymentEvent[]>;
    findLatestByType(requestId: string, eventType: EventType): Promise<PaymentEvent | null>;
    getTimeline(requestId: string): Promise<PaymentEvent[]>;
};
//# sourceMappingURL=paymentEventRepository.d.ts.map