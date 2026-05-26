export interface CreateSubscriptionRequest {
  subscription: {
    customerId: string;
    productRecurringCycleId: string;
  };
}

export interface ActivateSubscriptionRequest {
  subscription: {
    id: string;
    status: number;
  };
  changeReason: number;
  comment: string;
}

export interface ActivateUserRequest {
  UserVm: {
    id: string;
    subStatusId: number;
  };
}

export interface SwappingSubscription {
  id: string;
  statusValue?: string;
}

export interface UserSubscriptionsResponse {
  successful: boolean;
  data: {
    swappingSubscription: SwappingSubscription;
  };
}

export interface UserSwappingStatusResponse {
  successful: boolean;
  data: {
    isEligibleToSwap: boolean;
  };
}
