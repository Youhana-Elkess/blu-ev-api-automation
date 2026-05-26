/**
 * FILE: payment.model.ts
 * PURPOSE: Defines the exact structure (types) of the data we send to or receive from the Payment API.
 * 
 * HOW IT WORKS: TypeScript uses these interfaces to check our code before it runs. If we try to send a string
 * instead of a number, TypeScript will throw an error.
 * 
 * HOW TO WRITE A NEW ONE:
 * 1. Look at the API documentation (Swagger/Postman).
 * 2. Copy the JSON structure.
 * 3. Write `export interface YourNewRequestName { ... }`
 * 4. Define each field with its correct type (`string`, `number`, `boolean`). Use `?` for optional fields.
 */
export interface GrantFreeSubscriptionRequest {
  customerId: string;
  duration: {
    months: number;
    weeks: number;
  };
}

export interface PaymentApiResponse {
  success: boolean;
  message: string;
  data?: any;
}

export interface FawryCallbackRequest {
  fawryRefNumber: string;
  merchantRefNumber: string;
  paymentAmount: number;
  orderStatus: string;
}
