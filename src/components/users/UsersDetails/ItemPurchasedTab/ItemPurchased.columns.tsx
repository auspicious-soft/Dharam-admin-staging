import { ColumnDef } from "@tanstack/react-table";
import DataTableActions from "@/components/tableData/DataTableActions";
import { ItemPurchased } from "./ItemPurchased.types";

type ColumnProps = {
  onView: (row: ItemPurchased) => void;
  onDelete: (row: ItemPurchased) => Promise<void> | void;
};

export const itemPurchasedColumns = ({
  onView,
  onDelete,
}: ColumnProps): ColumnDef<ItemPurchased>[] => [
  { accessorKey: "purchaseType", header: "Purchase Type" },
  { accessorKey: "courseName", header: "Course Name" },
  { accessorKey: "planName", header: "Plan Name" },
  { accessorKey: "purchasedItem", header: "Purchased Item" },
  { accessorKey: "mode", header: "Mode" },
  { accessorKey: "amount", header: "Amount" },
  { accessorKey: "purchaseDate", header: "Purchase Date" },
  { accessorKey: "endDate", header: "End Date" },
  {
    header: "Action",
    cell: ({ row }) => {
      const { type, cancelled } = row.original;

      // ✅ MANUAL → show actions
      if (type === "Manual") {
        return (
          <DataTableActions
            onEdit={() => onView(row.original)}
            onDelete={() => onDelete(row.original)}
          />
        );
      }

      // ✅ PAID + CANCELLED → show text
      if (type === "Paid" && !cancelled) {
        return <DataTableActions onEdit={() => onView(row.original)} />;
      }

      if (type === "Paid" && cancelled) {
        return <span className="text-red-500 font-medium">Cancelled</span>;
      }

      // ✅ PAID (not cancelled) → empty
      return null;
    },
  },
];
