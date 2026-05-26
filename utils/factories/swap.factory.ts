import {
  SwapFinishRequest,
  SwapFinishBattery,
} from '../../api/models/swap.model';

export class SwapFactory {
  static claimFinishPayload(
    correlationId: number,
    stationId: string,
    outBattery: SwapFinishBattery,
  ): SwapFinishRequest {
    return {
      action: 'swap.finish',
      result: 26,
      correlationId,
      stationId,
      parameters: [{
        doorId: 1,
        outBattery,
      }],
    };
  }

  static exchangeFinishPayload(
    correlationId: number,
    stationId: string,
    inBattery: SwapFinishBattery,
    outBattery: SwapFinishBattery,
  ): SwapFinishRequest {
    return {
      action: 'swap.finish',
      result: 26,
      correlationId,
      stationId,
      parameters: [{
        doorId: 1,
        inBattery,
        outBattery,
      }],
    };
  }
}
