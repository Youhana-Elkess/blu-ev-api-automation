/**
 * FILE: payment-flow.spec.ts
 * PURPOSE: E2E tests validating the end-to-end payment and subscription flows.
 * 
 * HOW TO WRITE A NEW TEST:
 * 1. Define the test block: `test('should do something', async ({ myFixture }) => { ... });`
 * 2. Setup data (arrange).
 * 3. Make the API call (act).
 * 4. Verify API response with `expect()` (assert).
 * 5. Verify Database state with `expect()` (assert).
 */
import { test, expect } from '../fixtures';
import { UserFactory } from '../../utils/factories/user.factory';

test.describe('Payment & Subscription E2E Flows', () => {
  
  /**
   * TEST: Grant free subscription and verify in database
   * WHAT IT DOES: 
   * 1. Generates a fake user ID.
   * 2. Calls the API to grant a free subscription.
   * 3. Checks the API response is 200 OK.
   * 4. Queries the DB to ensure the `Status` column actually changed to `1` (Active).
   */
  test('should grant a free subscription and verify in database', async ({ paymentClient, paymentDb }) => {
    const customerId = UserFactory.createRandomCustomerId();
    
    // 1. Grant free subscription via API
    const response = await paymentClient.grantFreeSubscription({
      customerId: customerId,
      duration: { months: 1, weeks: 0 }
    });

    // 2. Assert API Response
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.message).toContain('successfully');

    // 3. Assert Database State (Direct DB Assertion)
    // Note: We'd need to know the table/schema to write a real query
    const res = await paymentDb.query(
      'SELECT "Status" FROM "Subscriptions" WHERE "CustomerId" = $1', 
      [customerId]
    );
    
    // This is where the "Stable & Scalable" part comes in
    expect(res.rowCount).toBe(1);
    expect(res.rows[0].Status).toBe(1); // Assuming 1 = Active
  });

  /**
   * TEST: Handle Fawry callback successfully
   * WHAT IT DOES: Mocks a payload from Fawry (payment gateway) and ensures our system accepts it with a 200 OK.
   */
  test('should handle Fawry callback successfully', async ({ paymentClient }) => {
    const payload = {
      fawryRefNumber: `TEST-${Date.now()}`,
      merchantRefNumber: `INV-${Date.now()}`,
      paymentAmount: 1000.00,
      orderStatus: 'PAID'
    };

    const response = await paymentClient.fawryCallback(payload);
    expect(response.status()).toBe(200);
  });
});
