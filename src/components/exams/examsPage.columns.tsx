import { ColumnDef } from "@tanstack/react-table";
import { FileItem } from "./examsPage.data";
import DataTableActions from "../tableData/DataTableActions";
import { Switch } from "../ui/switch";

type ColumnProps = {
  onEdit: (row: FileItem) => void;
  onDelete: (row: FileItem) => Promise<void> | void;
  onToggleStatus: (row: FileItem, nextChecked: boolean) => void;
  isStatusUpdating: (id: string) => boolean;
};

export const ExamsPageColumns = (
  activeTab: string,
  { onEdit, onDelete, onToggleStatus, isStatusUpdating }: ColumnProps
): ColumnDef<FileItem>[] => {
  return [
    {
      accessorKey: "order",
      header: "Order",
      enableSorting: false,
    },
    {
      accessorKey: "name",
      header: "Name",
    },
    {
      accessorKey: "totalQuestions",
      header: "Total Number of Questions",
      enableSorting: false,
    },
    // {
    //   accessorKey: "plan",
    //   header: "Premium",
    // },
    {
      accessorKey: "price",
      header: "Price",
      enableSorting: true,
      cell: ({ row }) =>
        row.original.price !== undefined ? row.original.price : "-",
    },
    {
      accessorKey: "duration",
      header: "Duration",
      enableSorting: false,
    },
    {
      header: "Action",
      cell: ({ row }) => {
        const normalizedStatus = String(row.original.status ?? "")
          .trim()
          .toUpperCase();

        return (
          <div className="flex gap-2">
            <DataTableActions
              onEdit={() => onEdit(row.original)}
              onDelete={() => onDelete(row.original)}
            />
            <Switch
              id={`exam-status-${row.original.id}`}
              checked={normalizedStatus !== "INACTIVE"}
              disabled={isStatusUpdating(row.original.id)}
              onCheckedChange={(nextChecked) =>
                onToggleStatus(row.original, nextChecked)
              }
            />
          </div>
        );
      },
    },
  ];
};
