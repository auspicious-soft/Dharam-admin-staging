import { useState } from "react";
import { DataTable } from "@/components/tableData/DataTable";
import { subscriptionsPurchasedcolumns } from "./subscriptionsPurchased.columns";
import { SubscriptionsPurchasedType } from "./subscriptionsPurchased.type";
import AddAccessDialog from "@/components/users/UsersDetails/ItemPurchasedTab/AddAccessDialog";
import { ItemPurchased } from "@/components/users/UsersDetails/ItemPurchasedTab/ItemPurchased.types";
import API from "@/services/api";
import { toast } from "sonner";

type SubscriptionsPurchasedTableProps = {
  data: SubscriptionsPurchasedType[];
  isLoading?: boolean;
  onSubscriptionsChanged?: () => void;
};

const toItemPurchased = (row: SubscriptionsPurchasedType): ItemPurchased => ({
  purchaseId: row.purchaseId,
  purchaseType: row.purchaseType,
  courseName: row.courseName,
  planName: row.planName,
  mode: row.mode,
  amount: row.amount,
  purchaseDate: row.purchaseDate,
  endDate: row.endDate,
  purchasedItem: row.purchasedItem,
  itemType: row.type,
  status: row.status,
  type: row.mode.trim().toLowerCase() === "manual" ? "Manual" : "Paid",
  cancelled: row.cancelled,
});

const SubscriptionsPurchasedTable = ({
  data,
  isLoading = false,
  onSubscriptionsChanged,
}: SubscriptionsPurchasedTableProps) => {
  const [open, setOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<ItemPurchased | null>(null);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (row: SubscriptionsPurchasedType) => {
    if (!row.purchaseId) {
      toast.error("Purchase ID not found.");
      return;
    }

    try {
      setIsDeleting(true);
      await API.delete("/admin/user-add-access", {
        params: {
          id: row.purchaseId,
        },
      });
      toast.success("Subscription deleted successfully.");
      onSubscriptionsChanged?.();
    } catch (error) {
      toast.error("Failed to delete subscription.");
      console.error("Failed to delete /admin/user-add-access:", error);
      throw error;
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <DataTable
        columns={subscriptionsPurchasedcolumns({
          onView: (row) => {
            setMode("edit");
            setSelectedFile(toItemPurchased(row));
            setOpen(true);
          },
          onDelete: handleDelete,
        })}
        data={data}
        isLoading={isLoading || isDeleting}
        loadingText="Loading subscriptions..."
      />

      {/* DIALOG */}
      <AddAccessDialog
        open={open}
        onOpenChange={setOpen}
        file={selectedFile}
        mode={mode}
        onSuccess={onSubscriptionsChanged}
      />
    </>
  );
};

export default SubscriptionsPurchasedTable;
