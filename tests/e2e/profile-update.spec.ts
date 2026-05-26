import { test, expect } from '../fixtures';
import { RedisUtil } from '../../utils/factories/redis.util';
import { faker } from '@faker-js/faker';
import path from 'path';
import * as crypto from 'crypto';

test.describe('Complete User Onboarding E2E Flow', () => {
    let redis: RedisUtil;
    const phoneNumber = '010' + faker.string.numeric(8);
    let authToken: string;
    let userId: string;

    test.beforeAll(async () => {
        redis = new RedisUtil();
    });

    test.afterAll(async () => {
        await redis.disconnect();
    });

    test('Full Flow: Auth -> Profile Update -> KYC Upload', async ({ authClient, userClient, kycClient, paymentClient, zohoClient }) => {
        test.setTimeout(300000);

        await test.step('Step 1: Mobile Authentication', async () => {
            await authClient.generateOtp({ phoneNumber });

            // Wait and fetch OTP
            await new Promise(resolve => setTimeout(resolve, 1000));
            const otp = await redis.getOtp(phoneNumber);
            expect(otp).toBeDefined();

            const response = await authClient.verifyOtp({ phoneNumber, otp: otp! });
            const result = await response.json();
            expect(result.successful).toBe(true);

            authToken = `Bearer ${result.data.userTokens.accessToken}`;
            userId = result.data.user.id;
            console.log('Step 1: Auth Result:', JSON.stringify(result.data, null, 2));
        });


        await test.step('Step 3: Profile Update', async () => {
            const profileData = {
                name: faker.person.fullName(),
                isPilot: 0,
                livingGovernorateId: 1,
                livingDistrictId: 173,
                workingGovernorateId: 1,
                workingDistrictId: 173,
                referralCode: '',
                fingerprint: 'UE1A.230829.050',
                ipAddress: '10.0.2.16'
            };

            const response = await userClient.updateProfile(profileData, authToken);
            expect(response.status()).toBe(200);
            const result = await response.json();
            expect(result.successful).toBe(true);
            console.log('Step 3: Profile Update Result:', JSON.stringify(result.data, null, 2));
        });

        await test.step('Step 4: KYC Document Upload', async () => {
            const assetsPath = path.resolve(__dirname, '../../test-assets');

            const filesToUpload = [
                { typeId: 1, filePath: path.join(assetsPath, 'id_front.jpg') },
                { typeId: 5, filePath: path.join(assetsPath, 'id_back.jpg') },
                { typeId: 6, filePath: path.join(assetsPath, 'receipt.jpg') }
            ];

            const response = await kycClient.uploadDocuments(authToken, filesToUpload);

            expect(response.status()).toBe(200);
            const result = await response.json();
            expect(result.successful).toBe(true);
            console.log('Step 4: KYC Upload Result:', JSON.stringify(result, null, 2));
        });


        await test.step('Step 2: Validate Lead in Zoho', async () => {
            console.log(`Searching for Lead with Phone: ${phoneNumber}`);
            const zohoToken = await zohoClient.getAccessToken();
            console.log('Successfully retrieved Zoho Token:', zohoToken);
            expect(zohoToken).toBeDefined();

            let response: any;
            let result: any;
            const maxRetries = 10;

            for (let i = 1; i <= maxRetries; i++) {
                console.log(`Zoho Search Attempt ${i}/${maxRetries}...`);

                // Use the searchLead method (?phone=)
                response = await zohoClient.searchLead(zohoToken, phoneNumber);

                if (response.status() === 200) {
                    result = await response.json();
                    break;
                }

                if (i < maxRetries) {
                    console.log(`Lead not found yet (${response.status()}). Waiting 10s for sync...`);
                    await new Promise(resolve => setTimeout(resolve, 10000));
                }
            }

            if (response.status() !== 200) {
                console.log(`Zoho Search failed after ${maxRetries} attempts with status: ${response.status()}`);
                console.log('Response body:', await response.text());
            }

            expect(response.status()).toBe(200);
            console.log('Step 2: Zoho Search Result:', JSON.stringify(result, null, 2));
            expect(result.data).toBeDefined();
            expect(result.data.length).toBeGreaterThan(0);
        });


        // await test.step('Step 5: Admin Activation', async () => {
        //     // 1. Admin Login
        //     const loginResponse = await authClient.loginOperator({
        //         username: "admin",
        //         password: "123123123",
        //     });
        //     const loginResult = await loginResponse.json();
        //     const adminToken = `Bearer ${loginResult.data.userTokens.accessToken}`;

        //     // 2. Update National ID and Status to Active (5)
        //     const nationalId = faker.string.numeric(14);
        //     const updatePayload = {
        //         UserVm: {
        //             id: userId,
        //             subStatusId: 8, // Active
        //             nationalId: nationalId
        //         }
        //     };

        //     const response = await userClient.updateUser(updatePayload, adminToken);

        //     expect(response.status()).toBe(200);
        //     const result = await response.json();
        //     expect(result.successful).toBe(true);
        //     console.log('Step 5: Admin Activation Result:', JSON.stringify(result.data, null, 2));
        // });

        // await test.step('Step 6: Create Subscription Request', async () => {
        //     const productId = '019da8f5-3c1d-70f2-b88d-7a6c0b9a4444';

        //     const response = await paymentClient.createSubscriptionRequest(productId, authToken, userId);

        //     expect(response.status()).toBe(200);
        //     const result = await response.json();
        //     expect(result.successful).toBe(true);
        //     console.log('Step 6: Subscription Request Result:', JSON.stringify(result, null, 2));
        // });

        // await test.step('Step 7: Get Fawry Reference Number', async () => {
        //     const response = await paymentClient.getFawryReferenceNumber(authToken, userId);

        //     expect(response.status()).toBe(200);
        //     const result = await response.json();
        //     expect(result.successful).toBe(true);
        //     console.log('Step 7: Fawry Reference Result:', JSON.stringify(result, null, 2));

        //     // Set variables for Step 8
        //     process.env.FAWRY_REF = result.data.referenceNumber.toString();
        //     process.env.MERCHANT_REF = result.data.merchantRefNumber;
        // });

        // await test.step('Step 8: Fawry Callback', async () => {

        //     const fawryRef = process.env.FAWRY_REF as string;
        //     const merchantRef = process.env.MERCHANT_REF as string;
        //     const amount = '500.00';
        //     const status = 'Paid';
        //     const method = 'PayAtFawry';
        //     const secretKey = '7960d948-76a6-456a-953b-b8d9260f7fe4';

        //     const rawData = fawryRef + merchantRef + amount + amount + status + method + '' + secretKey;
        //     const signature = crypto.createHash('sha256').update(rawData).digest('hex');

        //     const payload = {
        //         fawryRefNumber: fawryRef,
        //         merchantRefNumber: merchantRef,
        //         paymentAmount: 500.00,
        //         orderAmount: 500.00,
        //         orderStatus: status,
        //         paymentMethod: method,
        //         messageSignature: signature,
        //         customerMobile: "01000000000",
        //         orderItems: [
        //             {
        //                 itemCode: merchantRef,
        //                 price: 500.00,
        //                 quantity: 1
        //             }
        //         ]
        //     };

        //     const response = await paymentClient.fawryCallback(payload);
        //     const result = await response.json();

        //     console.log('Step 8: Callback Result:', JSON.stringify(result, null, 2));
        //     expect(response.status()).toBe(200);
        //     expect(result.successful).toBe(true);
        // });

        // await test.step('Step 9: Validate Subscription Status', async () => {
        //     const response = await paymentClient.getUserSubscriptions(userId, authToken);

        //     expect(response.status()).toBe(200);
        //     const result = await response.json();
        //     expect(result.successful).toBe(true);
        //     console.log('Step 9: Validate Subscription Status Result:', JSON.stringify(result, null, 2));
        //     expect(result.data.swappingSubscription.statusValue).toBe('Active');
        // });

        // await test.step('Step 10: Validate Customer in Zoho', async () => {
        //     const zohoToken = await zohoClient.getAccessToken();

        //     let response: any;
        //     let result: any;
        //     const maxRetries = 10;

        //     for (let i = 1; i <= maxRetries; i++) {
        //         console.log(`Zoho Customer Search Attempt ${i}/${maxRetries}...`);
        //         response = await zohoClient.searchCustomer(zohoToken, phoneNumber);

        //         if (response.status() === 200) {
        //             result = await response.json();
        //             break;
        //         }

        //         if (i < maxRetries) {
        //             console.log(`Customer not found yet (${response.status()}). Waiting 10s for sync...`);
        //             await new Promise(resolve => setTimeout(resolve, 10000));
        //         }
        //     }

        //     expect(response.status()).toBe(200);
        //     console.log('Step 10: Zoho Customer Search Result:', JSON.stringify(result, null, 2));
        //     expect(result.data).toBeDefined();
        //     expect(result.data.length).toBeGreaterThan(0);
        // });

    });
});
