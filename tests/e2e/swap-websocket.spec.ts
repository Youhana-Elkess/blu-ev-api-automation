import { test, expect } from '../fixtures';
import { SwapStatus } from '../../api/models/swap.model';

const STATION_ID = 'SAJ12012507000222';
const STATION_LAT = 30.02287792227644;
const STATION_LNG = 31.497938701963626;
const BATTERY_IN = 'BT1072030151011250610643';
const BATTERY_OUT = 'BT1072030151011250110556';
const PRODUCT_RECURRING_CYCLE_ID = '019da8f5-3c1d-70f2-b88d-7a6c0b9a5555';

test.describe('Battery Swap WebSocket Push (via last-result)', () => {
  test('should return SwapResult payload matching WebSocket contract', async ({ swapPage }) => {
    test.setTimeout(300000);

    // ----------------------------------------------------------------
    // Setup: create user + activate subscription
    // ----------------------------------------------------------------
    await test.step('Setup: Admin Login', async () => {
      await swapPage.loginAsAdmin();
    });

    await test.step('Setup: Create Portal User', async () => {
      await swapPage.createPortalUser();
    });

    await test.step('Setup: Activate User', async () => {
      await swapPage.activateUser();
    });

    await test.step('Setup: Create Subscription', async () => {
      await swapPage.createSubscription(PRODUCT_RECURRING_CYCLE_ID);
    });

    await test.step('Setup: Activate Subscription', async () => {
      await swapPage.activateSubscription();
    });

    await test.step('Setup: Verify Swapping Eligibility', async () => {
      await swapPage.verifySubscriptionActive();
      await swapPage.verifySwapEligibility();
    });

    // ----------------------------------------------------------------
    // Stage 1: Claim — verify last-result payload
    // ----------------------------------------------------------------
    await test.step('Stage 1: Perform Claim Swap', async () => {
      const correlationId = await swapPage.startSwap(STATION_ID, STATION_LAT, STATION_LNG);
      await swapPage.finishClaim(correlationId, STATION_ID, {
        id: BATTERY_OUT, soc: 83.0, doorId: 1, doorStatus: 1, temperature: 31,
      });
    });

    await test.step('Stage 1: Assert SwapResult from last-result', async () => {
      const result = await swapPage.getSwapResult();
      expect(result.status).toBe(SwapStatus.Success);
      expect(result.message).toBe('Swap completed.');
    });

    await test.step('Stage 1: Verify Claim History', async () => {
      const swaps = await swapPage.getLastSwaps();
      expect(swaps.length).toBeGreaterThanOrEqual(1);
      expect(swaps[0].isSuccess).toBe(true);
      expect(swaps[0].batterySerial).toBe(BATTERY_OUT);
    });

    // ----------------------------------------------------------------
    // Stage 2: Exchange — verify last-result payload again
    // ----------------------------------------------------------------
    await test.step('Stage 2: Wait for Rate Limiter', async () => {
      await swapPage.waitForRateLimiter();
    });

    await test.step('Stage 2: Perform Exchange Swap', async () => {
      const correlationId = await swapPage.startSwap(STATION_ID, STATION_LAT, STATION_LNG);
      await swapPage.finishExchange(correlationId, STATION_ID,
        { id: BATTERY_OUT, soc: 45.0, doorId: 1, doorStatus: 1, temperature: 28 },
        { id: BATTERY_IN, soc: 83.0, doorId: 1, doorStatus: 1, temperature: 31 },
      );
    });

    await test.step('Stage 2: Assert SwapResult from last-result', async () => {
      const result = await swapPage.getSwapResult();
      expect(result.status).toBe(SwapStatus.Success);
      expect(result.message).toBe('Swap completed.');
    });

    await test.step('Stage 2: Verify Exchange History', async () => {
      const swaps = await swapPage.getLastSwaps();
      expect(swaps.length).toBeGreaterThanOrEqual(3);
      expect(swaps[0].transactionTypeName).toBe('BatteryOUT');
      expect(swaps[0].isSuccess).toBe(true);
      expect(swaps[1].transactionTypeName).toBe('BatteryIN');
      expect(swaps[1].isSuccess).toBe(true);
      expect(swaps[2].transactionTypeName).toBe('BatteryOUT');
      expect(swaps[2].isSuccess).toBe(true);
    });
  });
});
