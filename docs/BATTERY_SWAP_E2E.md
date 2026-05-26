# Battery Swap E2E Test

## Overview

The swap flow E2E test simulates a complete real user journey through the BluEV swapping system: user onboarding → subscription purchase → first battery claim (UserGetBattery) → full battery exchange (BatteryExchange). Validates the entire Station API transaction lifecycle against the actual swap business logic in `SwapStartService` and `SwapFinishService`.

**Test files:**
- `tests/e2e/swap-flow.spec.ts` — full 14-step happy path (portal setup → claim → exchange)
- `tests/e2e/swap-websocket.spec.ts` — 12-step SwapResult payload contract via `last-result`
- `api/clients/ws.client.ts` — SignalR WebSocket client (ready for future server-side fix)
**Duration:** ~1.5 min each (65s is the rate limiter wait)
**Status:** Both passing

---

## Station API Client

**File:** `api/clients/station.client.ts`

| Method | HTTP | Gateway Route | Purpose |
|--------|------|--------------|---------|
| `startSwap()` | GET | `/gateway/station-api/api/station/swap/start` | Start a battery swap (returns correlationId) |
| `finishSwap()` | POST | `/gateway/station-api/api/station/swap/finish` | Mock ThingsBoard finish callback |
| `getLastSwaps()` | GET | `/gateway/station-api/api/station/swap/user/last-swaps/{userId}/days/{days}` | List recent swap attempts |
| `getLastSwapResult()` | GET | `/gateway/station-api/api/station/swap/last-result` | WebSocket swap result payload |

All registered in `tests/fixtures.ts` via timed proxy (auto-performance-metriced).

---

## Curl Commands

### 1. Swap Start — UserGetBattery (first claim)

```bash
curl -s 'https://staging.blu-ev.com/gateway/station-api/api/station/swap/start?stationId=SAJ12012507000222&latitude=30.02287792227644&longitude=31.497938701963626' \
  -H 'Authorization: Bearer <USER_JWT_TOKEN>' \
  -H 'X-Country: EG' | jq .
```

Response: `{ "data": "1779446916625", "successful": true, "errors": [] }`

The `data` field is the `correlationId` (= `swapId`). User has no prior transactions → `SwapType.UserGetBattery` → 1 OUT transaction created.

### 2. Swap Finish — UserGetBattery (no inBattery)

Only `outBattery` is sent because it's a `UserGetBattery` — user has no battery to return.

```bash
curl -s -X POST 'https://staging.blu-ev.com/gateway/station-api/api/station/swap/finish' \
  -H 'Authorization: Bearer <USER_JWT_TOKEN>' \
  -H 'X-Country: EG' \
  -H 'Content-Type: application/json' \
  -d '{
    "action": "swap.finish",
    "result": 26,
    "correlationId": 1779446916625,
    "stationId": "SAJ12012507000222",
    "parameters": [
      {
        "doorId": 1,
        "outBattery": { "id": "BT1072030151011250110556", "soc": 83.0, "doorId": 1, "doorStatus": 1, "temperature": 31 }
      }
    ]
  }' | jq .
```

Response: `{ "successful": true, "errors": [] }`

### 3. Swap Start — BatteryExchange (second swap)

Rate limiter requires ≥60s gap between starts. User now has `BT1072030151011250110556` assigned → `SwapType.BatteryExchange` → 2 transactions (IN + OUT) created.

```bash
curl -s 'https://staging.blu-ev.com/gateway/station-api/api/station/swap/start?stationId=SAJ12012507000222&latitude=30.02287792227644&longitude=31.497938701963626' \
  -H 'Authorization: Bearer <USER_JWT_TOKEN>' \
  -H 'X-Country: EG' | jq .
```

Response: `{ "data": "1779446984471", "successful": true, "errors": [] }`

### 4. Swap Finish — BatteryExchange (inBattery + outBattery)

User returns the old battery (`BT1072030151011250110556` as `inBattery`) and takes a new one (`BT1072030151011250610643` as `outBattery`).

```bash
curl -s -X POST 'https://staging.blu-ev.com/gateway/station-api/api/station/swap/finish' \
  -H 'Authorization: Bearer <USER_JWT_TOKEN>' \
  -H 'X-Country: EG' \
  -H 'Content-Type: application/json' \
  -d '{
    "action": "swap.finish",
    "result": 26,
    "correlationId": 1779446984471,
    "stationId": "SAJ12012507000222",
    "parameters": [
      {
        "doorId": 1,
        "inBattery": { "id": "BT1072030151011250110556", "soc": 45.0, "doorId": 1, "doorStatus": 1, "temperature": 28 },
        "outBattery": { "id": "BT1072030151011250610643", "soc": 83.0, "doorId": 1, "doorStatus": 1, "temperature": 31 }
      }
    ]
  }' | jq .
```

Response: `{ "successful": true, "errors": [] }`

### 5. Last Swaps History

```bash
curl -s 'https://staging.blu-ev.com/gateway/station-api/api/station/swap/user/last-swaps/<USER_GUID>/days/30' \
  -H 'Authorization: Bearer <USER_JWT_TOKEN>' \
  -H 'X-Country: EG' | jq .
```

After BatteryExchange response:
```json
{
  "data": [
    { "id": 725, "swapId": 1779446984471, "batteryId": "BT1072030151011250610643", "transactionTypeName": "BatteryOUT", "isSuccess": true, "responseStatus": "(26) Success" },
    { "id": 724, "swapId": 1779446984471, "batteryId": "BT1072030151011250110556", "transactionTypeName": "BatteryIN", "isSuccess": true, "responseStatus": "(26) Success" },
    { "id": 723, "swapId": 1779446916625, "batteryId": "BT1072030151011250110556", "transactionTypeName": "BatteryOUT", "isSuccess": true, "responseStatus": "(26) Success" }
  ],
  "successful": true
}
```

### 6. Last Swap Result (WebSocket payload)

```bash
curl -s 'https://staging.blu-ev.com/gateway/station-api/api/station/swap/last-result' \
  -H 'Authorization: Bearer <USER_JWT_TOKEN>' \
  -H 'X-Country: EG' | jq .
```

Response: `{ "status": 1, "message": "Swap completed." }`

---

## Swap Flow Architecture

```
User App                     Station API                ThingsBoard
    |                            |                          |
    |--- GET swap/start -------->|                          |
    |                            |--- Send command -------->|  (door open)
    |                            |   (correlationId: X)     |   |
    |                            |                          |   | (user swaps)
    |                            |<--- Callback ------------|   |
    |                            |   POST swap/finish       |
    |                            |   (correlationId: X)     |
    |<-- WS swap result --------|                          |
```

**In the E2E test**, we mock the ThingsBoard callback by calling `swap/finish` directly with the same `correlationId`. This validates the Station service's transaction processing, custody update, and result persistence — but **does not validate** the ThingsBoard outbound command or door-open hardware.

---

## Swap Type Determination Logic (from `SwapStartService.HandleSingleSwap`)

| Prior State | `GetUserBatteryAvailabiltyStatus` | Swap Type | Transactions Created |
|------------|----------------------------------|-----------|---------------------|
| No transactions | `IsGettingBattery` | `UserGetBattery` | 1 OUT |
| Last successful OUT | `IsGettingBattery` | `UserGetBattery` | 1 OUT |
| Last successful IN | `IsSwapping` | `BatteryExchange` | 1 IN + 1 OUT |

The test covers rows 1 (Stage 1) and 2 (Stage 2). Row 3 requires a user who has already returned a battery.

---

## Test Steps: Full Assertion Map

### Stage 1 — UserGetBattery (first battery claim)

| Step | Action | Assertions |
|------|--------|-----------|
| 1 | Mobile auth (OTP) | `status === 200`, `successful === true`, captures `userId` + `authToken` |
| 2 | Profile update | `status === 200`, `successful === true`, refreshes `authToken` |
| 3 | KYC upload (ID front + back + receipt) | `status === 200`, `successful === true`, refreshes `authToken` |
| 4 | Admin login + activate user | `status === 200`, `successful === true`, `subStatusId === 8` |
| 5 | Create subscription request | `status === 200`, `successful === true` |
| 6 | Get Fawry reference number | `status === 200`, `successful === true`, captures `referenceNumber` + `merchantRefNumber` |
| 7 | Fawry callback (pay) | `status === 200`, `successful === true` |
| 8 | Verify subscription Active | `status === 200`, `successful === true`, `swappingSubscription.statusValue === "Active"` |
| 9 | Check eligibility | `status === 200`, `successful === true`, `isEligibleToSwap === true` |
| 10 | **Start swap** → get correlationId | `status === 200`, `successful === true`, captures `Number(result.data)` |
| 11 | **Finish swap** (outBattery only) | `status === 200`, `successful === true` |
| 12 | **Verify swap history** | `swapId === correlationId`, `isSuccess === true`, `responseStatus === "(26) Success"`, `stationId === STATION_ID`, `batteryId === BATTERY_OUT`, `batterySerial === BATTERY_OUT` |
| 13 | Verify WebSocket result | `status === 1`, `message === "Swap completed."` |
| 14 | Verify payment eligibility | `status === 200`, `successful === true` |

### Stage 2 — BatteryExchange (return + take)

| Step | Action | Assertions |
|------|--------|-----------|
| 15 | Wait for rate limiter expiry | 65s delay (config is 1 min) |
| 16 | **Start second swap** | `status === 200`, `successful === true`, captures new `correlationId` |
| 17 | **Finish swap** (inBattery + outBattery) | `status === 200`, `successful === true` |
| 18 | **Verify second swap history** | 3 records (2 for second + 1 for first). Second OUT: `swapId` matches, `batteryId === BATTERY_IN`, `isSuccess === true`, `transactionTypeName === "BatteryOUT"`. Second IN: `swapId` matches, `batteryId === BATTERY_OUT`, `isSuccess === true`, `transactionTypeName === "BatteryIN"`. First OUT at index 2: `swapId` matches, `batteryId === BATTERY_OUT`, `isSuccess === true` |
| 19 | Verify final payment eligibility | `status === 200`, `successful === true` |
| 20 | Verify WebSocket result again | `status === 1`, `message === "Swap completed."` |

---

## Coverage: What This Test Catches

### Station Microservice API Regressions

| Component | What Breaks | Test Signal |
|-----------|------------|-------------|
| `SwapController.StartSwap` | Endpoint returns error, hangs, or returns wrong data | Steps 10/16 fail |
| `SwapStartService.HandleSingleSwap` | Swap type determination broken (wrong transaction count) | Step 18 fails — wrong number of records |
| `SwapStartService` thingsboard command | ThingsBoard send fails → start returns `successful: false` | Steps 10/16 fail |
| `DuplicateRequestsLimiter.IsDuplicateStartSwapRequest` | Rate limiter not enforced or clears too early | Step 16 succeeds before 60s |
| `SwapController.ReceiveSwapResponse` | Endpoint broken or returns error | Steps 11/17 fail |
| `SwapFinishService.ReceiveSwapResponseFromThingsboard` | Action validation broken ("swap.finish" not recognized) | Steps 11/17 fail |
| `SwapFinishService` — BatteryTransaction lookup | Wrong `correlationId`/`swapId` matching | Steps 11/17 fail (`successful: false`) |
| `HelperMethodsService.UpdateSwapBatteryTransaction` | `BatteryId` not assigned or `IsSuccess` not set | Step 12/18 fail (`batteryId` mismatch or `isSuccess === false`) |
| `BatteryTransactionService.UpdateFinishedSwapTransactions` | Transaction not persisted or DB error | Steps 11/17 fail or 12/18 show no records |
| `UserFinancialSwappingStatusService` | Eligibility check broken | Steps 9/14/19 fail |
| `GetLastSwapsByUserId` | History endpoint returns 500 or wrong data | Steps 12/18 fail |
| `GetUserLastSwapResult` | WebSocket result returns wrong status | Steps 13/20 fail |
| `[Authorize]` on controllers | Token validation broken | All steps fail with 401 |

### User Onboarding + Payment Integration

| Component | What Breaks | Test Signal |
|-----------|------------|-------------|
| Auth OTP flow | `generateOtp` or `verifyOtp` broken | Step 1 fails |
| Profile update | `updateProfile` error | Step 2 fails |
| KYC upload | Document upload or validation broken | Step 3 fails |
| Operator login | `loginOperator` credentials changed | Step 4 fails |
| User update (activation) | `updateUser` with `subStatusId: 8` fails | Step 4 fails |
| Subscription creation | Product ID not found or `createSubscriptionRequest` error | Step 5 fails |
| Fawry flow | `getFawryReferenceNumber` or callback processing broken | Steps 6-7 fail |
| Payment callback signature | SHA256 secret key mismatch | Step 7 fails |
| Subscription verification | `getUserSubscriptions` returns wrong status | Step 8 fails |

---

## Gaps: What This Test Does NOT Catch

| Gap | Why | Impact | Planned Mitigation |
|-----|-----|--------|-------------------|
| **ThingsBoard door-open command** | `swap/start` sends HTTP command to ThingsBoard; test bypasses real TB | TB unreachable or misconfigured → test still passes | Add integration test for `SendStationCommandAsync` using mock TB |
| **ThingsBoard callback payload contract** | Test sends our own payload format; TB might send different data | TB changes callback format → test still passes but real flow breaks | Periodically diff test payload against `ThingsBoardIncomingAlarmRequest` model |
| **Station hardware** | Door open/close, battery slot detection, SOC readings | Hardware fault → no API-level signal | Manual QA + station telemetry endpoint check |
| **WebSocket push** | `SendSwapResultThroughWebSocket` sends push after finish; test validates `last-result` REST fallback (same payload) | Real-time push broken but REST fallback still works | **Tested via `last-result` assertions** (see note below). Real WS push blocked by gateway (403) + JwtMiddleware crash on `/hub/negotiate` with Bearer token. Requires server-side fix. |
| **Mileage/quota calculation** | `CalculateUserMileageAsync` → `UserLastSwapQuota` → `update-quota`; test uses unlimited subscription | Limited-sub quota deduction not validated | Create limited-subscription test with `remainingQuota` assertion |
| **UserUsage table** | `CalculateUserUsage` creates `UserUsage` records; no Station DB access in `.env` | Usage not recorded → no test signal | Add `STATION_DB_URL` to env + `DbClient` fixture |
| **SBS / dual-battery flow** | Test only covers individual users with `numberOfBatteries: 1` | SBS group swap logic untested | Future test with `numberOfBatteries: 2` user |
| **SwapAttempt logging** | `LogFailedSwapAttempt` is called on failures; test doesn't verify | Swap errors not logged | Add assertion on `getLastSwaps` error fields |
| **SwapAlarm handling** | `HandleSwapFinishAlarms` called after finish; no alarm verification | Alarm not created | Add alarm endpoint check |
| **Analytics events** | `AnalyticsClient.SwappingFinished` and `AmplitudeClient.SendEvent` called async | Events not sent | Covered by analytics team's own tests |
| **Concurrent swaps** | Multiple users swapping at same station simultaneously | Race conditions not tested | Separate concurrency test |
| **Station offline / error paths** | Test only covers happy path | Station offline, battery unregistered, door timeout | Dedicated error-path tests |

### WebSocket Push Investigation (May 2026)

The `last-result` REST endpoint (`GET /api/station/swap/last-result`) returns the **same `SwapResult` payload** (`{ status, message }`) that `SendSwapResultThroughWebSocket` pushes over SignalR. Test `swap-websocket.spec.ts` validates this payload format matches the WebSocket contract.

A full SignalR hub test was attempted but blocked by three layers:

| Blocking Layer | Issue | Details |
|----------------|-------|---------|
| **Gateway** | WebSocket upgrade blocked (403) | `wss://staging.blu-ev.com/gateway/station-api/hub` returns 403. The gateway does not proxy WebSocket requests. |
| **JwtMiddleware** | Crashes on `/hub/negotiate` with Bearer token | `POST /hub/negotiate` with `Authorization: Bearer <token>` returns 500/connection-reset. Without the header it returns 200. This is a server-side bug — the middleware's exception handler crashes the Station API process. |
| **RegisterConnection** | Auth user never set in HttpContext | Even via LongPolling (which connects without auth), the hub method `RegisterConnection` checks `_sessionHelper.GetCurrentUser()` and throws `HubException("Unauthorized")` because the JwtMiddleware never attaches `ActiveContextUser` on hub requests. |

**Remediation:** The `WsClient` class (`api/clients/ws.client.ts`) and the test skeleton (`tests/e2e/swap-websocket.spec.ts`) are ready to use once the server-side JwtMiddleware bug is fixed. The fix requires either:
1. Adding `access_token` query parameter reading in `JwtMiddleware` (standard SignalR auth mode)
2. Or fixing the exception handling in `JwtMiddleware` for the `/hub` path so `ActiveContextUser` is properly set from the Bearer header

## Key Business Logic Validated

| Logic | Source Method | How Test Validates |
|-------|-------------|-------------------|
| First-time user → `UserGetBattery` | `HelperMethodsService.DetermineSwapType` | Only 1 OUT transaction in Stage 1 |
| Finish with only `outBattery` → user gets battery | `UpdateSwapBatteryTransaction` | `batteryId` set on swap history |
| User with battery → still `UserGetBattery` (not exchange) | `GetUserBatteryAvailabiltyStatus` | Stage 2 creates 1 OUT (not 2 transactions) |
| `action !== "swap.finish"` → silently ignored | `ReceiveSwapResponseFromThingsboard` | Not tested directly (hardcoded correct action) |
| `result === 26` → `IsSuccess = true` | `ThingsBoardSwapStatusExtensions.IsSuccess` | `isSuccess === true` on all swap records |
| `correlationId` links start→finish | `GetBatteryTransactionBySwapId` | `swapId` matches across API calls |
| Rate limiter: 1 min per user | `IsDuplicateStartSwapRequest` | Stage 2 waits 65s before calling start |
| Unused `inBattery` ignored for `UserGetBattery` | `UpdateSwapBatteryTransaction` (null-check on inTransaction) | Stage 1 sends `inBattery` in params but only 1 OUT recorded |

---

## Static Test Data

| Parameter | Value |
|-----------|-------|
| Station ID | `SAJ12012507000222` |
| Station Lat | `30.02287792227644` |
| Station Lng | `31.497938701963626` |
| Battery IN (returned by user) | `BT1072030151011250610643` |
| Battery OUT (taken by user) | `BT1072030151011250110556` |
| Operator credentials | `admin` / `123123123` |
| Subscription product ID | `019da8f5-3c1d-70f2-b88d-7a6c0b9a4444` |
| Fawry secret key | `7960d948-76a6-456a-953b-b8d9260f7fe4` |
| Rate limiter TTL | 1 min (`RateLimiterForIndividualSwapInMinutes`) |

---

## Running

```bash
# Run swap test only
npx playwright test --grep "Battery Swap"

# Run all e2e tests (swap + onboarding)
npx playwright test tests/e2e/

# Run in UI mode
npx playwright test --ui --grep "Battery Swap"
```

Test creates a real user via OTP, purchases subscription via Fawry callback, performs 2 swap cycles, and asserts Station API state at every step. Expected duration: ~1.5 min (mostly the 65s rate limiter wait).
