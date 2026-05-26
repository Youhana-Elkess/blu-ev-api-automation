import { BaseClient } from './base.client';
import { APIResponse } from '@playwright/test';

export class ZohoClient extends BaseClient {
    private accountsUrl = 'https://accounts.zoho.com';

    /**
     * METHOD: getAccessToken
     * WHAT IT DOES: Refreshes the Zoho OAuth2 token using the refresh_token grant type.
     */
    async getAccessToken(): Promise<string> {
        const response = await this.request.post(`${this.accountsUrl}/oauth/v2/token`, {
            form: {
                client_id: '1000.EJQFO919JM5L1SOH2KJFDSKX7LZCES',
                client_secret: 'bdc744b0f0f8354f225dd5c5e1688bb38e53db56c0',
                refresh_token: '1000.b2d2ff26e2db419ae1193fe0852a7e87.63211379a95113891a8ae60002dfb0a6',
                grant_type: 'refresh_token',
                redirect_uri: 'https://www.google.com/'
            }
        });

        if (!response.ok()) {
            throw new Error(`Failed to get Zoho Access Token: ${response.status()}`);
        }

        const result = await response.json();
        return result.access_token;
    }

    /**
     * METHOD: searchLead
     * WHAT IT DOES: Searches for a lead in Zoho CRM v2 using the phone number.
     */
    async searchLead(token: string, phoneNumber: string): Promise<APIResponse> {
        return await this.request.get(`https://www.zohoapis.com/crm/v2/Leads/search`, {
            params: {
                phone: phoneNumber
            },
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });
    }

    /**
     * METHOD: searchLeadByMobile
     * WHAT IT DOES: Searches for a lead in Zoho CRM v7 using criteria on the Mobile field.
     */
    /**
     * METHOD: searchLeadByMobile
     * WHAT IT DOES: Searches for a lead in Zoho CRM v7 using criteria on the Mobile field.
     */
    async searchLeadByMobile(token: string, phoneNumber: string): Promise<APIResponse> {
        // criteria=(Mobile:equals:"010...")
        const criteria = `(Mobile:equals:"${phoneNumber}")`;
        return await this.request.get(`https://www.zohoapis.com/crm/v7/Leads/search?criteria=${encodeURIComponent(criteria)}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });
    }

    /**
     * METHOD: searchCustomer
     * WHAT IT DOES: Searches for a record in the Zoho CRM v2 Customers module using criteria.
     */
    async searchCustomer(token: string, phoneNumber: string): Promise<APIResponse> {
        // criteria=(Phone_Number:equals:010...) - Removed quotes to match user CURL
        const criteria = `(Phone_Number:equals:${phoneNumber})`;
        return await this.request.get(`https://www.zohoapis.com/crm/v2/Customers/search?criteria=${encodeURIComponent(criteria)}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });
    }
}
