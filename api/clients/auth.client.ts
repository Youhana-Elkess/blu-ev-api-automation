import { APIResponse } from '@playwright/test';
import { BaseClient } from './base.client';
import { LoginOperatorRequest, RegisterOtpRequest, VerifyOtpRequest } from '../models/user.model';

export class AuthClient extends BaseClient {
    async loginOperator(payload: LoginOperatorRequest): Promise<APIResponse> {
        return await this.request.post('/gateway/usermanagement-apis/api/user-management/session/login-operator', {
            data: payload,
            headers: {
                'Content-Type': 'application/json',
                'X-Country': 'EG'
            }
        });
    }

    async generateOtp(payload: RegisterOtpRequest): Promise<APIResponse> {
        return await this.request.post('/gateway/usermanagement-apis/api/user-management/otp/generate', {
            data: payload,
            headers: {
                'Content-Type': 'application/json',
                'X-Country': 'EG'
            }
        });
    }

    async verifyOtp(payload: VerifyOtpRequest): Promise<APIResponse> {
        return await this.request.post('/gateway/usermanagement-apis/api/user-management/otp/verify', {
            data: payload,
            headers: {
                'Content-Type': 'application/json',
                'X-Country': 'EG'
            }
        });
    }

    async refreshToken(token: string): Promise<APIResponse> {
        return await this.request.get('/gateway/usermanagement-apis/api/user-management/auth/refresh-token', {
            headers: {
                'Authorization': token,
                'X-Country': 'EG'
            }
        });
    }

    async loginUser(payload: { username: string; password: string }): Promise<APIResponse> {
        return await this.request.post('/gateway/usermanagement-apis/api/user-management/session/login', {
            data: payload,
            headers: {
                'Content-Type': 'application/json',
                'X-Country': 'EG'
            }
        });
    }
}
