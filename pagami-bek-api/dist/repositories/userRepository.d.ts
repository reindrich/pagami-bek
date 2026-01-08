export interface User {
    id: string;
    phone_number: string;
    phone_verified: boolean;
    pin_hash: string | null;
    display_name: string | null;
    profile_photo_url: string | null;
    biometrics_enabled: boolean;
    language: string;
    created_at: Date;
    updated_at: Date;
    last_login_at: Date | null;
}
export interface CreateUserInput {
    phoneNumber: string;
    displayName?: string;
    language?: string;
}
export interface UpdateUserInput {
    displayName?: string;
    profilePhotoUrl?: string;
    biometricsEnabled?: boolean;
    language?: string;
    pinHash?: string;
    phoneVerified?: boolean;
    lastLoginAt?: Date;
}
export declare function createUser(input: CreateUserInput): Promise<User>;
export declare function findUserById(id: string): Promise<User | null>;
export declare function findUserByPhone(phoneNumber: string): Promise<User | null>;
export declare function updateUser(id: string, input: UpdateUserInput): Promise<User | null>;
export declare function deleteUser(id: string): Promise<boolean>;
declare const _default: {
    createUser: typeof createUser;
    findUserById: typeof findUserById;
    findUserByPhone: typeof findUserByPhone;
    updateUser: typeof updateUser;
    deleteUser: typeof deleteUser;
};
export default _default;
//# sourceMappingURL=userRepository.d.ts.map