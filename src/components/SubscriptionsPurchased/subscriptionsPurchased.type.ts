export type SubscriptionsPurchasedType = {
  purchaseId?: string;
  userName: string;
  purchaseType: string;
  courseName: string;
  planName: string;
  purchasedItem: string;
  type: string;
  mode: string;
  amount: string;
  purchaseDate: string;
  endDate: string;
  status: string;
  cancelled?: boolean;
};
