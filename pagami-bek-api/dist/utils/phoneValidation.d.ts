interface PhoneValidationResult {
    valid: boolean;
    formatted?: string;
    error?: string;
}
export declare function validatePhoneNumber(phone: string): PhoneValidationResult;
export declare function isArubaNumber(phone: string): boolean;
export declare function formatForDisplay(phone: string): string;
export declare function maskPhoneNumber(phone: string): string;
declare const _default: {
    validatePhoneNumber: typeof validatePhoneNumber;
    isArubaNumber: typeof isArubaNumber;
    formatForDisplay: typeof formatForDisplay;
    maskPhoneNumber: typeof maskPhoneNumber;
};
export default _default;
//# sourceMappingURL=phoneValidation.d.ts.map