# 🎓 API Automation Framework Master Tutorial

Welcome to the **Platform API Automation** project. This document is a comprehensive guide to our stable, scalable, and professional automation suite.

---

## 🏛️ 1. The 5 Pillars of Our Architecture

We use a **Modular Architecture** to separate concerns. This ensures that a change in the API URL doesn't break every test file.

### 1.1 The Foundation (Structure)
*   `api/clients/`: **The Hands.** Contains classes that handle HTTP communication. (e.g., `PaymentClient`).
*   `api/models/`: **The Skeleton.** TypeScript interfaces defining request/response structures.
*   `db/`: **The Truth.** Direct database connection logic using `pg` (PostgreSQL) for deep verification.
*   `utils/factories/`: **The Ingredients.** Generates dynamic, random test data via **Faker.js**.
*   `tests/`: **The Stories.** The actual E2E scenarios (`.spec.ts` files).
*   `config/`: **The Brain.** Environment variables (`.env`), URLs, and secret tokens.

### 1.2 The Communication Layer (`BaseClient`)
Every client inherits from `BaseClient.ts`.
*   **Automatic Headers:** It injects `Authorization: Bearer <token>` and `x-country: eg` into every request.
*   **Inheritance:** Use `protected getHeaders()` to ensure consistency across all services.

### 1.3 The Truth-Teller (`DbClient`)
API status codes (like `200 OK`) are not enough.
*   **Why DB assertions?** An API might return "Success" while failing to update the database.
*   **How to use:** Use `await db.query('SELECT...')` in your tests to verify the actual state of the system.

### 1.4 The Magic Glue (Fixtures)
Located in `tests/fixtures.ts`.
*   **Dependency Injection:** Instead of `new Client()`, you "ask" for fixtures in your test: `test('name', async ({ paymentClient }) => { ... })`.
*   **Auto-Cleanup:** Fixtures automatically close DB connections after the test finishes.

### 1.5 Data-Driven (`Factories`)
*   **Faker.js:** We generate unique emails, names, and UUIDs for every run.
*   **Isolation:** This allows multiple developers to run tests simultaneously without data collisions or "Unique Constraint" errors.

---

## 🔍 2. Deep Dive: Anatomy of a Test
Let's analyze `tests/e2e/free-subscription-expiry.spec.ts`:

```typescript
test('Step 1: Grant Free Subscription', async ({ paymentClient, paymentDb }) => {
  // 1. DATA PREPARATION (Using Factory)
  const customerId = UserFactory.createRandomCustomerId();

  // 2. ACTION (API Call via Client)
  const response = await paymentClient.grantFreeSubscription({
    customerId: customerId,
    duration: { months: 1, weeks: 0 }
  });

  // 3. API VERIFICATION (Gatekeeper)
  expect(response.status()).toBe(200);

  // 4. DEEP VERIFICATION (Direct DB Query)
  const dbResult = await paymentDb.query(
    'SELECT "Status" FROM "Subscriptions" WHERE "CustomerId" = $1',
    [customerId]
  );
  expect(dbResult.rowCount).toBe(1);      // Did it save?
  expect(dbResult.rows[0].Status).toBe(1); // Is the state correct?
});
```

---

## 🛠️ 3. The 5-Stage Blueprint for New Tests

Follow these stages in order to build a professional test from scratch:

### Stage 1: Define the Data Model
Create `api/models/<service>.model.ts`:
```typescript
export interface MyRequest {
  id: string;
  name: string;
}
```

### Stage 2: Create the Client Method
Add the endpoint logic to `api/clients/<service>.client.ts`:
```typescript
async myMethod(payload: MyRequest): Promise<APIResponse> {
  return await this.request.post(`${this.basePath}/endpoint`, {
    data: payload,
    headers: this.getHeaders(),
  });
}
```

### Stage 3: Prepare the Factory
Add a generator to `utils/factories/<service>.factory.ts`:
```typescript
static createPayload() {
  return { id: faker.string.uuid(), name: faker.person.fullName() };
}
```

### Stage 4: Register in Fixtures
If it's a new client, add it to `tests/fixtures.ts` so it can be injected.

### Stage 5: Write the Spec File
Create `tests/e2e/<scenario>.spec.ts` and combine the stages.

---

## 🧠 4. Mental Model & Troubleshooting

*   **"My test failed at Step 1"** ➡️ Check the **Client** URL or your `.env` **BASE_URL**.
*   **"The DB assertion failed"** ➡️ The API logic might be broken. Check the database manually or use logs.
*   **"I get 'Unique Constraint' error"** ➡️ You are probably using a static string. Switch to a **Factory** with `faker`.
*   **"I want to check a new table"** ➡️ Add a new query in your `.spec.ts` using the existing `paymentDb` or `userDb`.

---

## 🚀 5. Command Cheat Sheet
```bash
# Navigate to project
cd QA/api-automation

# Install everything
npm install

# Run all E2E tests
npm test

# Run a specific test file
npx playwright test tests/e2e/payment-flow.spec.ts

# View HTML Report
npx playwright show-report
```

---
*Last Updated: Thursday, May 7, 2026*
