# 🚀 API Automation Project Guide

This document provides a detailed roadmap of the project's architecture and a step-by-step tutorial for building new tests and methods.

---

## 🗺️ Project Roadmap

### 🏗️ Architecture Overview
The project is built on **Playwright Test** for API automation, following a modular Page Object Model (POM) like structure for APIs. It emphasizes:
- **Separation of Concerns**: UI, API logic, and data generation are decoupled.
- **Scalability**: New services can be added with minimal friction.
- **Database Validation**: Direct DB queries are used for state verification.

### 📁 Directory Structure
- **`/api`**: The core of the API interaction.
  - **`/clients`**: Contains service-specific classes (e.g., `UserClient`, `PaymentClient`) that inherit from `BaseClient`.
  - **`/models`**: TypeScript interfaces defining request/response structures.
- **`/db`**: Database connection logic (`DbClient`) and query utilities.
- **`/tests`**: Test suites.
  - **`fixtures.ts`**: The "Glue" that provides initialized clients to tests.
  - **`/e2e`**: End-to-end flow tests involving multiple endpoints or DB checks.
- **`/utils`**: Helper functions and **Factories** for generating dynamic test data.
- **`/config`**: Environment and global configuration.

---

## 🛠️ Step-by-Step Tutorial: Adding a New Test

### Step 1: Create an API Client
If you're testing a new service (e.g., `OrderService`), create a client in `api/clients/order.client.ts`.

```typescript
import { BaseClient } from './base.client';
import { APIResponse } from '@playwright/test';

export class OrderClient extends BaseClient {
  private basePath = '/api/v1/orders';

  async createOrder(payload: any): Promise<APIResponse> {
    return await this.request.post(this.basePath, {
      data: payload,
      headers: this.getHeaders(),
    });
  }
}
```

### Step 2: Register the Client in Fixtures
To make the client available in your tests, update `tests/fixtures.ts`.

```typescript
// 1. Import the client
import { OrderClient } from '../api/clients/order.client';

// 2. Add to MyFixtures type
type MyFixtures = {
  // ... existing
  orderClient: OrderClient;
};

// 3. Extend the base test
export const test = base.extend<MyFixtures>({
  // ... existing
  orderClient: async ({ request }, use) => {
    await use(new OrderClient(request));
  },
});
```

### Step 3: Use a Factory for Data
If the API requires complex data, use or create a factory in `utils/factories/`.

```typescript
// utils/factories/order.factory.ts
export const OrderFactory = {
  createRandomOrder() {
    return {
      productId: '123',
      quantity: Math.floor(Math.random() * 10) + 1,
    };
  }
};
```

### Step 4: Write the Test Case
Create a new spec file in `tests/e2e/order-flow.spec.ts`.

```typescript
import { test, expect } from '../fixtures';
import { OrderFactory } from '../../utils/factories/order.factory';

test.describe('Order Lifecycle', () => {
  test('should create a new order successfully', async ({ orderClient }) => {
    const payload = OrderFactory.createRandomOrder();
    
    const response = await orderClient.createOrder(payload);
    
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body).toHaveProperty('orderId');
  });
});
```

### Step 5: (Optional) Add Database Assertion
If the test needs to verify data in the DB, inject the `paymentDb` or `userDb` (or add a new one) from fixtures.

```typescript
test('should verify order in DB', async ({ orderClient, paymentDb }) => {
  // ... API call
  const res = await paymentDb.query('SELECT * FROM Orders WHERE OrderId = $1', [orderId]);
  expect(res.rowCount).toBe(1);
});
```

---

## 💡 Pro Tips
- **Environment Variables**: Use `.env` for sensitive data like tokens and DB URLs.
- **Logging**: Use `console.log` during development, but rely on Playwright reports for CI.
- **Isolation**: Each test should generate its own data to avoid collisions.
