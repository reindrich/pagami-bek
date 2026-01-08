interface SendSmsResult {
    success: boolean;
    messageId?: string;
    error?: string;
}
interface SmsService {
    sendOtp(phoneNumber: string, otp: string): Promise<SendSmsResult>;
    getLastOtp?(phoneNumber: string): string | undefined;
}
export declare const smsService: SmsService;
export declare function sendOtp(phoneNumber: string, otp: string): Promise<SendSmsResult>;
export declare function getDevOtp(phoneNumber: string): string | undefined;
declare const _default: {
    sendOtp: typeof sendOtp;
    getDevOtp: typeof getDevOtp;
};
export default _default;
//# sourceMappingURL=smsService.d.ts.map