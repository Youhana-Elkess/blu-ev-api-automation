import { test, expect } from '../fixtures';
import { RedisUtil } from '../../utils/factories/redis.util';
import { faker } from '@faker-js/faker';

test.describe('Mobile Authentication Flow', () => {
    let redis: RedisUtil;
    const phoneNumber = '010' + faker.string.numeric(8);

    test.beforeAll(async () => {
        redis = new RedisUtil();
    });

    test.afterAll(async () => {
        await redis.disconnect();
    });

    test('Verify OTP successfully via Redis', async ({ authClient }) => {
        let otp: string | null = null;

        await test.step('Step 1: Request OTP Generation', async () => {
            const response = await authClient.generateOtp({ phoneNumber });
            expect(response.status()).toBe(200);
            const result = await response.json();
            expect(result.successful).toBe(true);
        });

        await test.step('Step 2: Fetch OTP from Redis', async () => {
            // Short wait to ensure Redis is updated
            await new Promise(resolve => setTimeout(resolve, 1000));
            otp = await redis.getOtp(phoneNumber);
            expect(otp, 'OTP was not found in Redis').toBeDefined();
            console.log(`Fetched OTP for ${phoneNumber}: ${otp}`);
        });

        await test.step('Step 3: Verify OTP via API', async () => {
            const response = await authClient.verifyOtp({
                phoneNumber: phoneNumber,
                otp: otp!
            });

            expect(response.status(), 'OTP verification request failed').toBe(200);
            const result = await response.json();
            expect(result.successful, `OTP verification failed for ${otp}`).toBe(true);
            console.log('Verification Result:', JSON.stringify(result, null, 2));
        });
    });

    test('Fail verification with incorrect OTP', async ({ authClient }) => {
        await test.step('Request OTP', async () => {
            await authClient.generateOtp({ phoneNumber });
        });

        await test.step('Attempt verification with wrong code', async () => {
            const response = await authClient.verifyOtp({
                phoneNumber: phoneNumber,
                otp: '000000'
            });
            const result = await response.json();
            expect(result.successful).toBe(false);
        });
    });
});
