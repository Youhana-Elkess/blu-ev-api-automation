import { test, expect } from '../fixtures';
import { SwapStatus } from '../../api/models/swap.model';

const STATION_ID = 'SAJ12012507000222';
const STATION_LAT = 30.02287792227644;
const STATION_LNG = 31.497938701963626;
const BATTERY_IN = 'BT1072030151011250610643';
const BATTERY_OUT = 'BT1072030151011250110556';
const PRODUCT_RECURRING_CYCLE_ID = '019da8f5-3c1d-70f2-b88d-7a6c0b9a5555';

test.describe('Battery Swap E2E Flow', () => {
  test('Portal Create User → Activate Sub → Claim → Exchange', async ({ swapPage }) => {
    test.setTimeout(300000);

    await test.step('Step 1: Admin Login', async () => {
      await swapPage.loginAsAdmin();
    });

    await test.step('Step 2: Create User via Portal', async () => {
      await swapPage.createPortalUser();
    });

    await test.step('Step 3: Activate User (subStatusId: 8)', async () => {
      await swapPage.activateUser();
    });

    await test.step('Step 4: Create Subscription Directly', async () => {
      await swapPage.createSubscription(PRODUCT_RECURRING_CYCLE_ID);
    });

    await test.step('Step 5: Activate Subscription (status: Active)', async () => {
      await swapPage.activateSubscription();
    });

    await test.step('Step 6: Verify Subscription is Active', async () => {
      await swapPage.verifySubscriptionActive();
    });

    await test.step('Step 7: Verify Swap Eligibility', async () => {
      await swapPage.verifySwapEligibility();
    });

    // ----------------------------------------------------------------
    // Stage 1: UserGetBattery — first battery claim
    // ----------------------------------------------------------------
    await test.step('Step 8: Start Battery Swap (Claim)', async () => {
      const correlationId = await swapPage.startSwap(STATION_ID, STATION_LAT, STATION_LNG);
      await swapPage.finishClaim(correlationId, STATION_ID, {
        id: BATTERY_OUT, soc: 83.0, doorId: 1, doorStatus: 1, temperature: 31,
      });
    });

    await test.step('Step 9: Verify Claim History', async () => {
      const swaps = await swapPage.getLastSwaps();
      expect(swaps.length).toBeGreaterThanOrEqual(1);
      const swap = swaps[0];
      expect(swap.isSuccess).toBe(true);
      expect(swap.stationId).toBe(STATION_ID);
      expect(swap.batteryId).toBe(BATTERY_OUT);
      expect(swap.batterySerial).toBe(BATTERY_OUT);
    });

    await test.step('Step 10: Verify WebSocket Result (last-result payload)', async () => {
      const result = await swapPage.getSwapResult();
      expect(result.status).toBe(SwapStatus.Success);
      expect(result.message).toBe('Swap completed.');
    });

    // ----------------------------------------------------------------
    // Stage 2: BatteryExchange — return BATTERY_OUT, take BATTERY_IN
    // ----------------------------------------------------------------
    await test.step('Step 11: Wait for Rate Limiter (1 min)', async () => {
      await swapPage.waitForRateLimiter();
    });

    await test.step('Step 12: Start Second Swap (Exchange)', async () => {
      const correlationId = await swapPage.startSwap(STATION_ID, STATION_LAT, STATION_LNG);
      await swapPage.finishExchange(correlationId, STATION_ID,
        { id: BATTERY_OUT, soc: 45.0, doorId: 1, doorStatus: 1, temperature: 28 },
        { id: BATTERY_IN, soc: 83.0, doorId: 1, doorStatus: 1, temperature: 31 },
      );
    });

    await test.step('Step 13: Verify Exchange History', async () => {
      const swaps = await swapPage.getLastSwaps();
      expect(swaps.length).toBeGreaterThanOrEqual(3);
      expect(swaps[0].transactionTypeName).toBe('BatteryOUT');
      expect(swaps[0].isSuccess).toBe(true);
      expect(swaps[0].batteryId).toBe(BATTERY_IN);
      expect(swaps[1].transactionTypeName).toBe('BatteryIN');
      expect(swaps[1].isSuccess).toBe(true);
      expect(swaps[1].batteryId).toBe(BATTERY_OUT);
      expect(swaps[2].transactionTypeName).toBe('BatteryOUT');
      expect(swaps[2].isSuccess).toBe(true);
      expect(swaps[2].batteryId).toBe(BATTERY_OUT);
    });

    await test.step('Step 14: Verify WebSocket Result After Exchange', async () => {
      const result = await swapPage.getSwapResult();
      expect(result.status).toBe(SwapStatus.Success);
      expect(result.message).toBe('Swap completed.');
    });
  });
});
