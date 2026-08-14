"use client";

import { DataTable } from "@/components/tableData/DataTable";
import { ColumnDef, type SortingState } from "@tanstack/react-table";
import type { Dispatch, SetStateAction } from "react";
import { FileItem } from "./users.data";

type Props = {
  data: FileItem[];
  columns: ColumnDef<FileItem>[];
  isLoading?: boolean;
  manualSorting?: boolean;
  sorting?: SortingState;
  onSortingChange?: Dispatch<SetStateAction<SortingState>>;
};

const UsersTable = ({
  data,
  columns,
  isLoading = false,
  manualSorting,
  sorting,
  onSortingChange,
}: Props) => {
  return (
    <DataTable
      data={data}
      columns={columns}
      isLoading={isLoading}
      tableClassName="min-w-[900px] table-fixed"
      manualSorting={manualSorting}
      sorting={sorting}
      onSortingChange={onSortingChange}
    />
  );
};

export default UsersTable; 
