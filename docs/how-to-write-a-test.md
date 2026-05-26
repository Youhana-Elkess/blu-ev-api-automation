# 🚀 Step-by-Step Mentor Guide: Writing an E2E API Test

Welcome! This guide walks you through exactly how your current E2E test was built, using the files and structures already present in your project.

We are automating the **Create User** flow. We will login as `admin_saudi` to get a token, generate a random user, and pass that token to the `/add-user` endpoint.

---

## 🛠️ STEP 1: The Data Models
We map our JSON payloads to TypeScript interfaces. 

**File:** `api/models/user.model.ts`
We have defined exactly what the Login request and Add User request look like:

```typescript
export interface LoginOperatorRequest {
  username: string;
  password: string;
}

export interface AddUserRequest {
  userVm: {
    name: string;
    username: string;
    email: string | null;
    phoneNumber: string;
    password: string;
    subStatusId: number;
    status: number;
    userType: string;
    groupId: string | null;
    nationalId: string;
  };
  vehicleVm: {
    plateNumber: string;
    motorNumber: string;
    chassisNumber: string;
  };
}
```

---

## 🏭 STEP 2: The Data Factory
We use factories to generate random data so our test doesn't fail due to duplicate users.

**File:** `utils/factories/user.factory.ts`
We use `createRandomUser()` to get a fresh payload:

```typescript
import { faker } from '@faker-js/faker';

export class UserFactory {
  static createRandomUser() {
    return {
      firstName: faker.person.firstName(),
      lastName: faker.person.lastName(),
      email: faker.internet.email(),
      phoneNumber: faker.phone.number(),
      password: 'Password123!',
    };
  }
}
```
*(Note: As you refine your test in the future, you may want to update this factory to return all the exact fields required by `AddUserRequest.userVm` like `name`, `subStatusId`, etc.)*

---

## 🔌 STEP 3: The API Clients (The POM)
We translate our raw API calls into reusable methods.

### 1. The Auth Client
**File:** `api/clients/auth.client.ts`
Handles the login.

```typescript
import { APIResponse } from '@playwright/test';
import { BaseClient } from './base.client';
import { LoginOperatorRequest } from '../models/user.model';

export class AuthClient extends BaseClient {
  async loginOperator(payload: LoginOperatorRequest): Promise<APIResponse> {
    return await this.request.post('/gateway/usermanagement-apis/api/user-management/session/login-operator', {
      data: payload,
      headers: {
        'Content-Type': 'application/json',
        'X-Country': 'eg'
      }
    });
  }
}
```

### 2. The User Client
**File:** `api/clients/user.client.ts`
Handles the user creation, and explicitly passes the `authToken` we get from login.

```typescript
import { BaseClient } from './base.client';
import { APIResponse } from '@playwright/test';
import { AddUserRequest } from '../models/user.model';

export class UserClient extends BaseClient {
  private basePath = '/usermanagement-apis/api/user-management/users';

  async createUser(payload: AddUserRequest, authToken: string): Promise<APIResponse> {
    return await this.request.post('/gateway/usermanagement-apis/api/user-management/User/add-user', {
      data: payload,
      headers: {
        'Content-Type': 'application/json',
        'X-Country': 'eg',
        'Authorization': authToken,
      },
    });
  }
}
```

---

## 🧰 STEP 4: The Fixtures
**File:** `tests/fixtures.ts`
We make sure `AuthClient` and `UserClient` are registered so Playwright automatically injects them into our tests.

```typescript
import { AuthClient } from '../api/clients/auth.client';
import { UserClient } from '../api/clients/user.client';
// ...
export const test = base.extend<MyFixtures>({
  authClient: async ({ request }, use) => {
    await use(new AuthClient(request)); 
  },
  userClient: async ({ request }, use) => {
    await use(new UserClient(request));
  },
  // ...
});
```

---

## 🧪 STEP 5: The E2E Test
Here is the complete script tying it all together exactly as you wrote it. 

**File:** `tests/e2e/create-User.spec.ts`

```typescript
import { test, expect } from "../fixtures";
import { UserFactory } from "../../utils/factories/user.factory";

test.describe('User Management', () => {
    test('should successfully login as an admin and create a new user', async ({ userClient, authClient }) => {

        console.log("step 1: login as an admin");
        // We log in with the admin_saudi credentials
        const loginResponse = await authClient.loginOperator({
            username: "admin_saudi",
            password: "123123123",
        });

        // Ensure login succeeded
        expect(loginResponse.status()).toBe(200);

        // Parse the JSON and extract the token dynamically
        const loginResponseBody = await loginResponse.json();
        const token = loginResponseBody.data?.token || loginResponseBody.token;
        expect(token).toBeTruthy();

        console.log("Step 2: Preparing dynamic user data...");
        // Use the factory to generate random data
        const newUserPayload = UserFactory.createRandomUser();

        console.log("Step 3: Creating the new user...");
        // Hit the Add User API with our payload and the injected token
        // (Note: We cast the payload format to match what the backend expects using 'as any')
        const createResponse = await userClient.createUser({
            userVm: newUserPayload as any, 
            vehicleVm: {} as any
        }, token);

        // Validate the response
        expect(createResponse.status()).toBe(200);
        const createdUserResponse = await createResponse.json();
        const userId = createdUserResponse.id;

        expect(userId).toBeTruthy(); 
    });
});
```

---

## 🏃‍♂️ STEP 6: Run the Test
Open your terminal and execute:
```bash
npx playwright test tests/e2e/create-User.spec.ts
```
