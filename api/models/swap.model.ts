export interface SwapFinishBattery {
  id: string;
  soc: number;
  doorId: number;
  doorStatus: number;
  temperature: number;
}

export interface SwapFinishParameter {
  doorId: number;
  inBattery?: SwapFinishBattery;
  outBattery?: SwapFinishBattery;
}

export interface SwapFinishRequest {
  action: string;
  result: number;
  correlationId: number;
  stationId: string;
  parameters: SwapFinishParameter[];
}

export interface StartSwapResponse {
  successful: boolean;
  data: number;
}

export interface FinishSwapResponse {
  successful: boolean;
}

export interface SwapRecord {
  swapId: number;
  isSuccess: boolean;
  responseStatus: string;
  stationId: string;
  batteryId: string;
  batterySerial: string;
  transactionTypeName?: string;
}

export enum SwapStatus {
  Initialized = 0,
  Success = 1,
  Failed = 2,
  NotFound = 3,
  BatteryTaken = 4,
}

export interface SwapResult {
  status: SwapStatus;
  message: string;
}
