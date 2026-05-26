/**
 * FILE: user.client.ts
 * PURPOSE: Handles all API calls related to Users.
 * 
 * HOW TO WRITE A NEW METHOD:
 * Follow the same pattern as `createUser` or `getUser`. Use `this.request.put` for updates, etc.
 */
import { BaseClient } from './base.client';
import { APIResponse } from '@playwright/test';
import { AddUserRequest, UpdateProfileRequest } from '../models/user.model';


export class UserClient extends BaseClient {
  private basePath = '/usermanagement-apis/api/user-management/users';

  /**
   * METHOD: createUser
   * WHAT IT DOES: Registers a new user.
   */
  async createUser(payload: AddUserRequest, authToken: string): Promise<APIResponse> {
    return await this.request.post('/gateway/usermanagement-apis/api/user-management/User/add-user', {
      data: payload,
      headers: {
        'Content-Type': 'application/json',
        'X-Country': 'EG',
        'Authorization': authToken,
      },
    });
  }



  /**
   * METHOD: getUser
   * WHAT IT DOES: Fetches the details of a specific user by their ID.
   */
  async getUser(id: string, authToken: string): Promise<APIResponse> {
    return await this.request.get(`/gateway${this.basePath}/${id}`, {
      headers: {
        'Authorization': authToken,
        'X-Country': 'EG'
      },
    });
  }

  /**
     * METHOD: updateUser
     * WHAT IT DOES: Updates specific fields of a user (Partial update).
     */
  async updateUser(payload: any, authToken: string): Promise<APIResponse> {
    return await this.request.patch('/gateway/usermanagement-apis/api/user-management/user/updateUser', {
      data: payload,
      headers: {
        'Accept': '*/*',
        'Content-Type': 'application/json;odata.metadata=minimal;odata.streaming=true',
        'Authorization': authToken,
        'X-Country': 'EG'
      },
    });
  }

  /**
   * METHOD: updateProfile
   * WHAT IT DOES: Updates the mobile user's profile details.
   */
  async updateProfile(payload: UpdateProfileRequest, authToken: string): Promise<APIResponse> {
    return await this.request.post('/gateway/usermanagement-apis/api/user-management/user/profile/update', {
      data: payload,
      headers: {
        'Content-Type': 'application/json',
        'X-Country': 'EG',
        'Authorization': authToken,
      },
    });
  }

}
