/**
 * FILE: fixtures.ts
 * PURPOSE: Playwright Fixtures magically inject our API Clients and DB connections directly into our tests.
 * 
 * HOW IT WORKS: Playwright looks at the arguments in your test (e.g., `({ paymentClient })`). It sees that here,
 * instantiates the `PaymentClient`, and hands it to the test automatically.
 * 
 * HOW TO ADD A NEW FIXTURE:
 * 1. Add it to the `MyFixtures` type.
 * 2. Add it to the `base.extend<MyFixtures>` object.
 * 3. Use `await use(new YourNewClient(request));` inside the fixture definition.
 */
import { test as base } from '@playwright/test';
import { UserClient } from '../api/clients/user.client';
import { PaymentClient } from '../api/clients/payment.client';
import { AuthClient } from '../api/clients/auth.client';
import { KycClient } from '../api/clients/kyc.client';
import { ZohoClient } from '../api/clients/zoho.clients';
import { StationClient } from '../api/clients/station.client';
import { SwapPage } from '../api/pages/swap.page';
import { WsClient } from '../api/clients/ws.client';
import { DbClient } from '../db/db.client';
import { createTimedRequest } from '../utils/metrics-collector';

type MyFixtures = {
  userClient: UserClient;
  authClient: AuthClient;
  kycClient: KycClient;
  paymentClient: PaymentClient;
  stationClient: StationClient;
  swapPage: SwapPage;
  wsClient: WsClient;
  paymentDb: DbClient;
  userDb: DbClient;
  zohoClient: ZohoClient;
};

export const test = base.extend<MyFixtures>({
  // Injects the User API Client
  userClient: async ({ request }, use) => {
    await use(new UserClient(createTimedRequest(request)));
  },
  // Injects the KYC API Client
  kycClient: async ({ request }, use) => {
    await use(new KycClient(createTimedRequest(request)));
  },
  // Injects the Payment API Client
  paymentClient: async ({ request }, use) => {
    await use(new PaymentClient(createTimedRequest(request)));
  },
  // Injects the Scheduler API Client
  authClient: async ({ request }, use) => {
    await use(new AuthClient(createTimedRequest(request)));
  },
  // Automatically opens and closes a connection to the Payment DB for tests
  paymentDb: async ({ }, use) => {
    const db = new DbClient(process.env.PAYMENT_DB_URL!);
    await use(db);
    await db.close(); // Cleanup happens here automatically!
  },
  // Automatically opens and closes a connection to the User DB for tests
  userDb: async ({ }, use) => {
    const db = new DbClient(process.env.USER_MANAGEMENT_DB_URL!);
    await use(db);
    await db.close();
  },
  stationClient: async ({ request }, use) => {
    await use(new StationClient(createTimedRequest(request)));
  },
  swapPage: async ({ authClient, userClient, paymentClient, stationClient }, use) => {
    await use(new SwapPage(authClient, userClient, paymentClient, stationClient));
  },
  wsClient: async ({ }, use) => {
    const client = new WsClient();
    await use(client);
    await client.disconnect();
  },
  zohoClient: async ({ request }, use) => {
    await use(new ZohoClient(createTimedRequest(request)));
  },
});

export { expect } from '@playwright/test';
