// api/models/user.model.ts

export interface LoginOperatorRequest {
    username: string;
    password: string;
}

export interface AddUserRequest {
    userVm: {
        name: string;
        username: string;
        email: string | null;
        phoneNumber: string;
        password: string;
        subStatusId: number;
        status: number;
        userType: string;
        groupId?: string | null;
        nationalId: string;
    };
    vehicleVm: {
        plateNumber: string;
        motorNumber: string;
        chassisNumber: string;
    };
}

export interface UpdateUserRequest {
    UserVm: {
        id: string;
        nationalId?: string;
        subStatusId?: number;
    }
}
export interface RegisterOtpRequest {
    phoneNumber: string;
}

export interface VerifyOtpRequest {
    phoneNumber: string;
    otp: string;
    deviceToken?: string;
    countryCode?: string;
}

export interface UpdateProfileRequest {
    name: string;
    isPilot: number;
    livingGovernorateId: number;
    livingDistrictId: number;
    workingGovernorateId: number;
    workingDistrictId: number;
    referralCode: string | null;
    fingerprint: string | null;
    ipAddress: string | null;
}
