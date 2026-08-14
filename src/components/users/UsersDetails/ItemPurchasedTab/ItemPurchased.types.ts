export type ItemPurchased = {
  purchaseId?: string;
  purchaseType: string;
  courseName: string;
  planName: string;
  mode: string;
  amount: string;
  purchaseDate: string;
  endDate: string;
  purchasedItem: string;
  itemType: string;
  status: string;
  type: "Manual" | "Paid";
  cancelled?: boolean;
};
