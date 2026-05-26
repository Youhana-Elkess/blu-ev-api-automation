import { expect } from '@playwright/test';
import { AuthClient } from '../clients/auth.client';
import { UserClient } from '../clients/user.client';
import { PaymentClient } from '../clients/payment.client';
import { StationClient } from '../clients/station.client';
import { UserFactory } from '../../utils/factories/user.factory';
import { SubscriptionFactory } from '../../utils/factories/subscription.factory';
import { SwapFactory } from '../../utils/factories/swap.factory';
import { StartSwapResponse, SwapFinishBattery, SwapRecord, SwapResult } from '../models/swap.model';
import { UserSubscriptionsResponse, UserSwappingStatusResponse } from '../models/subscription.model';

export class SwapPage {
  private adminToken: string = '';
  private userToken: string = '';
  private userId: string = '';
  private subscriptionId: string = '';

  constructor(
    private authClient: AuthClient,
    private userClient: UserClient,
    private paymentClient: PaymentClient,
    private stationClient: StationClient,
  ) {}

  async loginAsAdmin(username = 'admin', password = '123123123'): Promise<void> {
    const response = await this.authClient.loginOperator({ username, password });
    const result = await response.json();
    expect(response.status()).toBe(200);
    this.adminToken = `Bearer ${result.data.userTokens.accessToken}`;
  }

  async createPortalUser(): Promise<{ username: string; password: string }> {
    const payload = UserFactory.createOperatorPayload();
    const response = await this.userClient.createUser(payload, this.adminToken);
    const result = await response.json();
    expect(response.status()).toBe(200);
    this.userId = result.data.id;

    const loginResponse = await this.authClient.loginUser({
      username: payload.userVm.username!,
      password: payload.userVm.password,
    });
    const loginResult = await loginResponse.json();
    expect(loginResponse.status()).toBe(200);
    this.userToken = `Bearer ${loginResult.data.userTokens.accessToken}`;

    return { username: payload.userVm.username!, password: payload.userVm.password };
  }

  async activateUser(): Promise<void> {
    const payload = SubscriptionFactory.activateUserPayload(this.userId);
    const response = await this.userClient.updateUser(payload, this.adminToken);
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.successful).toBe(true);
  }

  async createSubscription(productRecurringCycleId: string): Promise<void> {
    const payload = SubscriptionFactory.createSubscriptionPayload(this.userId, productRecurringCycleId);
    const response = await this.paymentClient.createNewUserSubscription(payload, this.adminToken);
    expect(response.status()).toBe(200);
  }

  async activateSubscription(): Promise<void> {
    const subsResponse = await this.paymentClient.getUserSubscriptions(this.userId, this.adminToken);
    const subsResult: UserSubscriptionsResponse = await subsResponse.json();
    expect(subsResponse.status()).toBe(200);
    expect(subsResult.successful).toBe(true);
    this.subscriptionId = subsResult.data.swappingSubscription.id;

    const payload = SubscriptionFactory.activateSubscriptionPayload(this.subscriptionId);
    const response = await this.paymentClient.updateUserSubscription(payload, this.adminToken);
    expect(response.status()).toBe(200);
  }

  async verifySubscriptionActive(): Promise<void> {
    const response = await this.paymentClient.getUserSubscriptions(this.userId, this.userToken);
    const result: UserSubscriptionsResponse = await response.json();
    expect(response.status()).toBe(200);
    expect(result.successful).toBe(true);
    expect(result.data.swappingSubscription.statusValue).toBe('Active');
  }

  async verifySwapEligibility(): Promise<void> {
    const response = await this.paymentClient.getUserSwappingStatus(this.userId, this.userToken);
    const result: UserSwappingStatusResponse = await response.json();
    expect(response.status()).toBe(200);
    expect(result.successful).toBe(true);
    expect(result.data.isEligibleToSwap).toBe(true);
  }

  async startSwap(stationId: string, lat: number, lng: number): Promise<number> {
    const response = await this.stationClient.startSwap(stationId, lat, lng, this.userToken);
    const result: StartSwapResponse = await response.json();
    expect(response.status()).toBe(200);
    expect(result.successful).toBe(true);
    return Number(result.data);
  }

  async finishClaim(correlationId: number, stationId: string, outBattery: SwapFinishBattery): Promise<void> {
    const payload = SwapFactory.claimFinishPayload(correlationId, stationId, outBattery);
    const response = await this.stationClient.finishSwap(payload, this.userToken);
    const result = await response.json();
    expect(response.status()).toBe(200);
    expect(result.successful).toBe(true);
  }

  async finishExchange(
    correlationId: number, stationId: string,
    inBattery: SwapFinishBattery, outBattery: SwapFinishBattery,
  ): Promise<void> {
    const payload = SwapFactory.exchangeFinishPayload(correlationId, stationId, inBattery, outBattery);
    const response = await this.stationClient.finishSwap(payload, this.userToken);
    const result = await response.json();
    expect(response.status()).toBe(200);
    expect(result.successful).toBe(true);
  }

  async getLastSwaps(days = 30): Promise<SwapRecord[]> {
    const response = await this.stationClient.getLastSwaps(this.userId, days, this.userToken);
    const result = await response.json();
    expect(result.successful).toBe(true);
    return result.data as SwapRecord[];
  }

  async getLastSwapResult(): Promise<string> {
    const response = await this.stationClient.getLastSwapResult(this.userToken);
    return await response.text();
  }

  async getSwapResult(): Promise<SwapResult> {
    const response = await this.stationClient.getLastSwapResult(this.userToken);
    const result = await response.json();
    return result as SwapResult;
  }

  async waitForRateLimiter(ms = 65000): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, ms));
  }

  getAdminToken(): string { return this.adminToken; }
  getUserToken(): string { return this.userToken; }
  getUserId(): string { return this.userId; }
  getSubscriptionId(): string { return this.subscriptionId; }
}
