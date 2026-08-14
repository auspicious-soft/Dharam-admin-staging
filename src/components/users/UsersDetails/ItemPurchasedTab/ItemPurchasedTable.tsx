import { useState } from "react";
import { DataTable } from "@/components/tableData/DataTable";
import { itemPurchasedColumns } from "./ItemPurchased.columns";
import AddAccessDialog from "./AddAccessDialog";
import { ItemPurchased } from "./ItemPurchased.types";
import { Button } from "@/components/ui/button";
import API from "@/services/api";
import { toast } from "sonner";

type Props = {
  data?: ItemPurchased[];
  isLoading?: boolean;
  userId?: string;
  onAccessChanged?: () => void;
};

const ItemPurchasedTable = ({
  data = [],
  isLoading = false,
  userId,
  onAccessChanged,
}: Props) => {
  const [open, setOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<ItemPurchased | null>(null);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (row: ItemPurchased) => {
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
      toast.success("Access deleted successfully.");
      onAccessChanged?.();
    } catch (error) {
      toast.error("Failed to delete access.");
      console.error("Failed to delete /admin/user-add-access:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-4 mt-2">
        {/* HEADER */}
        <div className="flex justify-between flex-wrap gap-2 md:gap-4">
          <h2 className="text-Black text-lg font-bold capitalize">
            Access
          </h2>

          <Button
          variant="secondary"
          className="h-[44px]"
            onClick={() => {
              setMode("create");
              setSelectedFile(null);
              setOpen(true);
            }}
          >
           Add Access Manually
          </Button>
        </div>

        {/* TABLE */}
        <DataTable
          columns={itemPurchasedColumns({
            onView: (row) => {
              setMode("edit");      
              setSelectedFile(row); 
              setOpen(true);
            },
            onDelete: handleDelete,
          })}
          data={data}
          isLoading={isLoading || isDeleting}
          loadingText="Loading purchases..."
        />
      </div>

      {/* DIALOG */}
      <AddAccessDialog
        open={open}
        onOpenChange={setOpen}
        file={selectedFile}
        mode={mode}
        userId={userId}
        onSuccess={onAccessChanged}
      />
    </>
  );
};

export default ItemPurchasedTable;
