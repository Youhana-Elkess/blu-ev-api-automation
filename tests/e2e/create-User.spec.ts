import { test, expect } from "../fixtures";
import { UserFactory } from "../../utils/factories/user.factory";

test.describe('User Management', () => {
    test('should successfully login as an admin and create a new user', async ({ userClient, authClient }) => {

        console.log("Step 1: Login as an admin");
        console.log("BASE_URL in process.env:", process.env.BASE_URL);

        const loginResponse = await authClient.loginOperator({
            username: "admin",
            password: "123123123",
        });

        expect(loginResponse.status(), await loginResponse.text()).toBe(200);

        const loginResponseBody = await loginResponse.json();
        // Extracting token from the actual path the API returns
        let token = loginResponseBody.data?.tokenInfo?.token || loginResponseBody.data?.userTokens?.token || loginResponseBody.data?.token || loginResponseBody.token;
        if (!token) {
            const match = JSON.stringify(loginResponseBody).match(/"([^"]*eyJhbGciOiJI[^"]*)"/);
            if (match) token = match[1];
        }
        expect(token).toBeTruthy();

        console.log("Step 2: Preparing dynamic user data...");
        const newUserPayload = UserFactory.createOperatorPayload();

        console.log("Step 3: Creating the new user...");
        const createResponse = await userClient.createUser(newUserPayload, token);
        expect(createResponse.status(), await createResponse.text()).toBe(200);

        const createdUserResponse = await createResponse.json();
        console.log('User created successfully:', createdUserResponse.data?.id);

        console.log("Step 4: Updating user sub-status...");
        const updatePayload = {
            UserVm: {
                id: createdUserResponse.data.id,
                subStatusId: 5 // Example: Active sub-status
            }
        };
        const updateResponse = await userClient.updateUser(updatePayload, token);
        expect(updateResponse.status(), await updateResponse.text()).toBe(200);
        console.log("User sub-status updated successfully");
    });
});