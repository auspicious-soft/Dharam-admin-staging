import { SubscriptionsPurchasedType } from "./subscriptionsPurchased.type";

export const subscriptionsPurchaseddata: SubscriptionsPurchasedType[] = [
  {
    userName: "John Doe",
    purchaseType: "MOCK_EXAM",
    courseName: "-",
    planName: "-",
    purchasedItem: "Name of Exam",
    type: "INDIVIDUAL",
    mode: "MANUAL",
    amount: "$199.99",
    purchaseDate: "10/10/2023",
    endDate: "10/10/2024",
    status: "SUCCESS",
  },

  {
    userName: "Jane Smith",
    purchaseType: "COURSE",
    courseName: "Gold",
    planName: "Gold",
    purchasedItem: "Gold",
    type: "SUBSCRIPTION",
    mode: "STRIPE",
    amount: "$149.99",
    purchaseDate: "09/01/2023",
    endDate: "09/01/2024",
    status: "CANCELLED",
    cancelled: true, // ❌ shows "Cancelled"
  },

  {
    userName: "John Doe",
    purchaseType: "MOCK_EXAM",
    courseName: "-",
    planName: "-",
    purchasedItem: "Name of Exam",
    type: "INDIVIDUAL",
    mode: "MANUAL",
    amount: "$199.99",
    purchaseDate: "10/10/2023",
    endDate: "10/10/2023",
    status: "SUCCESS",
  },

  {
    userName: "Jane Smith",
    purchaseType: "COURSE",
    courseName: "Silver",
    planName: "Silver",
    purchasedItem: "Silver",
    type: "FREE_TRIAL",
    mode: "STRIPE",
    amount: "$0",
    purchaseDate: "08/15/2023",
    endDate: "08/15/2023",
    status: "SUCCESS",
    // ✅ NOT cancelled → Action column will be EMPTY (return null)
  },
];
