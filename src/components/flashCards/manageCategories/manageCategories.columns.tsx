import { ColumnDef } from "@tanstack/react-table";
import { FileItem } from "./manageCategories.data";
import DataTableActions from "@/components/tableData/DataTableActions";
import { Button } from "@/components/ui/button";
import { NavArrowDown, NavArrowUp } from "iconoir-react";

type ColumnProps = {
  onEdit: (row: FileItem) => void;
  onDelete: (id: string) => void;
  onMoveUp: (row: FileItem) => void;
  onMoveDown: (row: FileItem) => void;
  reorderingCategoryId?: string | null;
};

export const ManageCategoriesColumns = ({
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  reorderingCategoryId,
}: ColumnProps): ColumnDef<FileItem>[] => {
  return [
    {
      accessorKey: "nameCategory",
      header: "Name of Category",
    },
    {
      accessorKey: "numberFlashCards",
      header: "Total Number of Flash Cards",
      enableSorting: false,
    },
    {
      accessorKey: "price", 
      header: "Price",
      enableSorting: false,
      cell: ({ getValue }) => {
        const price = getValue<number>();
        return `$${price}`;
      },
    },
    {
      accessorKey: "order",
      header: "Order",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">#{row.original.order}</span>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="h-8 w-8"
            disabled={reorderingCategoryId === row.original.id}
            onClick={() => onMoveUp(row.original)}
          >
            <NavArrowUp className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="h-8 w-8"
            disabled={reorderingCategoryId === row.original.id}
            onClick={() => onMoveDown(row.original)}
          >
            <NavArrowDown className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
    {
      header: "Action",
      cell: ({ row }) => (
        <div className="flex gap-2">
          <DataTableActions
            onEdit={() => onEdit(row.original)}
            onDelete={() => onDelete(row.original.id)}
          />
        </div>
      ),
    },
  ];
};
