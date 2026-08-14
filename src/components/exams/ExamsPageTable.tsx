"use client";

import { DataTable } from "@/components/tableData/DataTable";
import { ColumnDef, SortingState } from "@tanstack/react-table";
import { FileItem } from "./examsPage.data";

type Props = {
  data: FileItem[];
  columns: ColumnDef<FileItem>[];
  isLoading?: boolean;
  sorting?: SortingState;
  onSortingChange?: React.Dispatch<React.SetStateAction<SortingState>>;
};

const ExamsPageTable = ({
  data,
  columns,
  isLoading = false,
  sorting,
  onSortingChange,
}: Props) => {
  return (
    <DataTable
      data={data}
      columns={columns}
      isLoading={isLoading}
      loadingText="Loading exams..."
      manualSorting={Boolean(onSortingChange)}
      sorting={sorting}
      onSortingChange={onSortingChange}
    />
  );
};

export default ExamsPageTable; 
