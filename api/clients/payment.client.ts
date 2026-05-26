/**
 * FILE: payment.client.ts
 * PURPOSE: Houses all the API endpoints related to Payments and Subscriptions.
 * 
 * HOW TO WRITE A NEW METHOD:
 * 1. Define async method: `async myMethod(payload: MyModelType): Promise<APIResponse>`
 * 2. Use `this.request.post` (or get/put/delete).
 * 3. Pass the URL and the data/headers.
 * 4. Return the result.
 */
import { BaseClient } from './base.client';
import { APIResponse } from '@playwright/test';
import { GrantFreeSubscriptionRequest } from '../models/payment.model';

export class PaymentClient extends BaseClient {
  private basePath = '/api/new-payment/subscriptions';

  /**
   * METHOD: grantFreeSubscription
   * WHAT IT DOES: Grants a free subscription to a specific customer.
   */
  async grantFreeSubscription(payload: GrantFreeSubscriptionRequest): Promise<APIResponse> {
    return await this.request.post(`${this.basePath}/grant-user-free-subscription`, {
      data: payload,
      headers: this.getHeaders(),
    });
  }

  /**
   * METHOD: suspendExpiredFreeSubscriptions
   * WHAT IT DOES: Triggers the suspension of any subscriptions that have passed their expiry date.
   */
  async suspendExpiredFreeSubscriptions(): Promise<APIResponse> {
    return await this.request.post(`${this.basePath}/suspend-expired-free-subscriptions`, {
      headers: this.getHeaders(),
    });
  }

  /**
   * METHOD: fawryCallback
   * WHAT IT DOES: Simulates a webhook payment confirmation from the Fawry system.
   */
  async fawryCallback(payload: any): Promise<APIResponse> {
    return await this.request.post(`/gateway/payment-apis/api/new-payment/fawry/FawryCallBack`, {
      data: payload,
      headers: {
        'Content-Type': 'application/json',
        'X-Country': 'EG'
      },
    });
  }

  async createSubscriptionRequest(productId: string, authToken: string, userId: string): Promise<APIResponse> {
    return await this.request.post(`/gateway/payment-apis/api/new-payment/subscriptions/CreateSubscriptionRequest?productId=${productId}`, {
      headers: {
        'Authorization': authToken,
        'X-Country': 'EG',
        'accept-language': 'ar-SA',
        'version': '2.4.4.staging',
        'buildNumber': '129',
        'OperatingSystem': 'android',
        'userId': userId
      }
    });
  }

  /**
   * Method get user subscriptions
   * WHAT IT DOES: Fetches the details of a specific user's subscriptions.
   */
  async getUserSubscriptions(userId: string, authToken: string): Promise<APIResponse> {
    return await this.request.get('/gateway/payment-apis/api/new-payment/subscriptions/Get-User-Subscriptions', {
      params: { userId },
      headers: {
        'X-Country': 'EG',
        'Authorization': authToken,
      },
    });
  }

  async getUserSwappingStatus(userId: string, authToken: string): Promise<APIResponse> {
    return await this.request.get('/gateway/payment-apis/api/new-payment/subscriptions/User-Swapping-Status', {
      params: { userId },
      headers: {
        'X-Country': 'EG',
        'Authorization': authToken,
      },
    });
  }

  async getFawryReferenceNumber(authToken: string, userId: string): Promise<APIResponse> {
    return await this.request.get('/gateway/payment-apis/api/new-payment/fawry/GetFawryReferenceNumberForUnpaidInvoices?isRenewingSubscription=false', {
      headers: {
        'Authorization': authToken,
        'X-Country': 'EG',
        'accept-language': 'en',
        'version': '2.4.4.staging',
        'buildNumber': '129',
        'OperatingSystem': 'android'
      }
    });
  }

  async createNewUserSubscription(payload: any, authToken: string): Promise<APIResponse> {
    return await this.request.post('/gateway/payment-apis/api/new-payment/subscriptions/CreateNewUserSubscription', {
      data: payload,
      headers: {
        'Authorization': authToken,
        'Content-Type': 'application/json',
        'X-Country': 'EG',
      },
    });
  }

  async updateUserSubscription(payload: any, authToken: string): Promise<APIResponse> {
    return await this.request.post('/gateway/payment-apis/api/new-payment/subscriptions/UpdateUserSubscription', {
      data: payload,
      headers: {
        'Authorization': authToken,
        'Content-Type': 'application/json',
        'X-Country': 'EG',
      },
    });
  }
}
