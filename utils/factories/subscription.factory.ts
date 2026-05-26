import {
  CreateSubscriptionRequest,
  ActivateSubscriptionRequest,
  ActivateUserRequest,
} from '../../api/models/subscription.model';

const CHANGE_REASON_ACTIVATE = 106;

export class SubscriptionFactory {
  static createSubscriptionPayload(customerId: string, productRecurringCycleId: string): CreateSubscriptionRequest[] {
    return [{
      subscription: {
        customerId,
        productRecurringCycleId,
      },
    }];
  }

  static activateUserPayload(userId: string): ActivateUserRequest {
    return { UserVm: { id: userId, subStatusId: 8 } };
  }

  static activateSubscriptionPayload(subscriptionId: string): ActivateSubscriptionRequest {
    return {
      subscription: { id: subscriptionId, status: 1 },
      changeReason: CHANGE_REASON_ACTIVATE,
      comment: 'Activate via test',
    };
  }
}
