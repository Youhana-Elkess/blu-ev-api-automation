import { test, expect } from '../fixtures';

test.describe('Zoho API Debugging', () => {
    // MANUALLY SET THE PHONE NUMBER HERE FOR DEBUGGING
    const debugPhoneNumber = '01048745665';

    test('Debug: Get Token and Search Lead', async ({ zohoClient }) => {
        console.log(`--- Starting Zoho Debug for Phone: ${debugPhoneNumber} ---`);

        // 1. Get Access Token
        console.log('Step 1: Refreshing Access Token...');
        const token = await zohoClient.getAccessToken();
        expect(token).toBeDefined();
        console.log('Access Token retrieved successfully.');

        // 2. Search Lead using the currently implemented searchLead method
        console.log(`Step 2: Searching for Lead with phone: ${debugPhoneNumber}...`);
        const response = await zohoClient.searchLead(token, debugPhoneNumber);

        console.log(`Response Status: ${response.status()}`);

        let result: any;
        if (response.status() === 200) {
            result = await response.json();
            console.log('Search Result:', JSON.stringify(result, null, 2));

            if (result.data && result.data.length > 0) {
                console.log(`SUCCESS: Found ${result.data.length} record(s).`);
                console.log(`First Record Full Name: ${result.data[0].Full_Name}`);
                console.log(`First Record Mobile: ${result.data[0].Mobile}`);
            } else {
                console.log('WARNING: Status 200 but data array is empty.');
            }
        } else if (response.status() === 204) {
            console.log('RESULT: 204 No Content (No record found with this phone number).');
        } else {
            console.log('ERROR: Search failed.');
            console.log('Response Body:', await response.text());
        }

        expect([200, 204]).toContain(response.status());
        if (response.status() === 200) {
            expect(result.data).toBeDefined();
            expect(result.data.length).toBeGreaterThan(0);
            expect(result.data[0].Comment).toBe('National ID is already associated with another user');
            console.log('Assertion Success: Comment field matches expected value.');
        }
    });
});
