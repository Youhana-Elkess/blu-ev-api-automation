import { BaseClient } from './base.client';
import { APIResponse } from '@playwright/test';

export class StationClient extends BaseClient {
  async getAllStations(authToken: string): Promise<APIResponse> {
    return await this.request.get('/gateway/station-api/api/Station/Station/GetAllAsync', {
      headers: { 'Authorization': authToken, 'X-Country': 'EG' },
    });
  }

  async startSwap(stationId: string, lat: number, lng: number, authToken: string): Promise<APIResponse> {
    return await this.request.get('/gateway/station-api/api/station/swap/start', {
      params: { stationId, latitude: lat, longitude: lng },
      headers: { 'Authorization': authToken, 'X-Country': 'EG' },
    });
  }

  async finishSwap(payload: any, authToken: string): Promise<APIResponse> {
    return await this.request.post('/gateway/station-api/api/station/swap/finish', {
      data: payload,
      headers: { 'Authorization': authToken, 'Content-Type': 'application/json', 'X-Country': 'EG' },
    });
  }

  async getLastSwaps(userId: string, days: number, authToken: string): Promise<APIResponse> {
    return await this.request.get(`/gateway/station-api/api/station/swap/user/last-swaps/${userId}/days/${days}`, {
      headers: { 'Authorization': authToken, 'X-Country': 'EG' },
    });
  }

  async getLastSwapResult(authToken: string): Promise<APIResponse> {
    return await this.request.get('/gateway/station-api/api/station/swap/last-result', {
      headers: { 'Authorization': authToken, 'X-Country': 'EG' },
    });
  }
}
