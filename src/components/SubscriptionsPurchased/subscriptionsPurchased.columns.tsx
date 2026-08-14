import { ColumnDef } from "@tanstack/react-table";
import DataTableActions from "@/components/tableData/DataTableActions";
import { SubscriptionsPurchasedType } from "./subscriptionsPurchased.type";

type ColumnProps = {
  onView: (row: SubscriptionsPurchasedType) => void;
  onDelete: (row: SubscriptionsPurchasedType) => Promise<void> | void;
};

export const subscriptionsPurchasedcolumns = ({
  onView,
  onDelete,
}: ColumnProps): ColumnDef<SubscriptionsPurchasedType>[] => [
  { accessorKey: "userName", header: "User Name" },
  { accessorKey: "type", header: "Type" },
  { accessorKey: "purchaseType", header: "Purchase Type" },
  { accessorKey: "courseName", header: "Course Name" },
  { accessorKey: "planName", header: "Plan Name" },
  { accessorKey: "purchasedItem", header: "Purchased Item" },
  { accessorKey: "mode", header: "Mode" },
  { accessorKey: "amount", header: "Amount" },
  { accessorKey: "purchaseDate", header: "Purchase Date" },
  { accessorKey: "endDate", header: "End Date" },
  { accessorKey: "status", header: "Status" },
  {
    header: "Action",
    cell: ({ row }) => {
      const isManual = row.original.mode.trim().toLowerCase() === "manual";

      return (
        <DataTableActions
          onEdit={() => onView(row.original)}
          onDelete={isManual ? () => onDelete(row.original) : undefined}
        />
      );
    },
  },
];
