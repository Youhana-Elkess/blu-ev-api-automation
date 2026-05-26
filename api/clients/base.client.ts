/**
 * FILE: base.client.ts
 * PURPOSE: The parent class for all API clients. It handles the common things like Authorization headers.
 * 
 * HOW IT WORKS: Every other client (like UserClient) extends this class. When they make a request, they use `this.getHeaders()`
 * which automatically attaches the token and default headers.
 * 
 * HOW TO WRITE A NEW ONE (if needed, though you usually extend this, not rewrite it):
 * 1. Inject the Playwright `APIRequestContext`.
 * 2. Set up shared properties like tokens.
 */
import { APIRequestContext, APIResponse } from '@playwright/test';

export abstract class BaseClient {
  protected request: APIRequestContext;
  protected token: string;

  constructor(request: APIRequestContext) {
    this.request = request;
    this.token = process.env.AUTH_TOKEN || '';
  }

  /**
   * METHOD: getHeaders
   * WHAT IT DOES: Merges your custom headers with the mandatory Auth token and country code.
   * HOW TO USE: Pass `{}` or `{ 'My-Header': 'value' }` when making an API call.
   */
  protected getHeaders(extraHeaders?: Record<string, string>) {
    return {
      'Authorization': `Bearer ${this.token}`,
      'x-country': 'eg',
      ...extraHeaders,
    };
  }
}
