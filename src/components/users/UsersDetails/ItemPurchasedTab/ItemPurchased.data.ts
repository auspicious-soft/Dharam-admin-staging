import { ItemPurchased } from "./ItemPurchased.types";

export const itemPurchasedData: ItemPurchased[] = [
  {
    purchaseType: "MOCK_EXAM",
    courseName: "PMP",
    planName: "N/A",
    mode: "MANUAL",
    amount: "$199.99",
    purchaseDate: "10/10/2023",
    endDate: "10/10/2024",
    purchasedItem: "Name of Exam",
    itemType: "INDIVIDUAL",
    status: "SUCCESS",
    type: "Manual",
  },

  {
    purchaseType: "COURSE",
    courseName: "N/A",
    planName: "Gold",
    mode: "PAID",
    amount: "$149.99",
    purchaseDate: "09/01/2023",
    endDate: "09/01/2024",
    purchasedItem: "Gold",
    itemType: "SUBSCRIPTION",
    status: "CANCELLED",
    type: "Paid",
    cancelled: true, // ❌ shows "Cancelled"
  },

  {
    purchaseType: "MOCK_EXAM",
    courseName: "PMP",
    planName: "N/A",
    mode: "MANUAL",
    amount: "$199.99",
    purchaseDate: "10/10/2023",
    endDate: "10/10/2023",
    purchasedItem: "Name of Exam",
    itemType: "INDIVIDUAL",
    status: "SUCCESS",
    type: "Manual",
  },

  {
    purchaseType: "COURSE",
    courseName: "N/A",
    planName: "Silver",
    mode: "PAID",
    amount: "$99.99",
    purchaseDate: "08/15/2023",
    endDate: "08/15/2023",
    purchasedItem: "Silver",
    itemType: "SUBSCRIPTION",
    status: "SUCCESS",
    type: "Paid",
    // ✅ NOT cancelled → Action column will be EMPTY (return null)
  },
];
