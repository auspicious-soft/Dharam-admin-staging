import { ColumnDef } from "@tanstack/react-table";
import { FileItem } from "./questions.data";
import DataTableActions from "../tableData/DataTableActions";
import { Button } from "../ui/button";
import { Download, Upload } from "iconoir-react";

interface QuestionsColumnsOptions {
  onCategoryClick?: (row: FileItem) => void;
  onDelete?: (row: FileItem) => Promise<void> | void;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const QuestionsColumns = (
  activeTab: string,
  options?: QuestionsColumnsOptions
): ColumnDef<FileItem>[] => {
  const columns: ColumnDef<FileItem>[] = [
    {
      accessorKey: "categoryName",
      header: "Category Name",
      cell: ({ row }) => (
        <button
          onClick={() => options?.onCategoryClick?.(row.original)}
          className="text-left text-primary hover:underline"
        >
          {row.original.categoryName}
        </button>
      ),
    },
    { accessorKey: "totalQuestions", header: "Total Number of Questions" },
    {
      header: "Action",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {/* <Button className="rounded-lg" size="icon">
            <Download className="h-4 w-4" />
          </Button>
          <Button className="rounded-lg" size="icon">
            <Upload className="h-4 w-4" />
          </Button> */}

          <DataTableActions
            onDelete={() => options?.onDelete?.(row.original)}
          />
        </div>
      ),
    },
  ];

  return columns;
};
