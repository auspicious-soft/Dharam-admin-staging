"use client";

import { useState, useMemo } from "react";
import { DataTable } from "@/components/tableData/DataTable";
import { MockExamsItem } from "./mockExams.data";
import { ColumnDef, SortingState } from "@tanstack/react-table";
import ViewReportDialog from "../users/UsersDetails/ViewReportDialog";
import { MockExamsColumns } from "./mockExams.columns";

type Props = {
  data: MockExamsItem[];
  isLoading?: boolean;
  sorting?: SortingState;
  onSortingChange?: React.Dispatch<React.SetStateAction<SortingState>>;
};

const MockExamsTable = ({
  data,
  isLoading = false,
  sorting,
  onSortingChange,
}: Props) => {
  const [open, setOpen] = useState(false);
  const [selectedExam, setSelectedExam] = useState<MockExamsItem | null>(null);

  const columns: ColumnDef<MockExamsItem>[] = useMemo(
    () =>
      MockExamsColumns((exam) => {
        setSelectedExam(exam);
        setOpen(true);
      }),
    []
  );

  return (
    <>
      <DataTable
        data={data}
        columns={columns}
        isLoading={isLoading}
        loadingText="Loading mock exam results..."
        manualSorting={Boolean(onSortingChange)}
        sorting={sorting}
        onSortingChange={onSortingChange}
      />

      <ViewReportDialog
        open={open}
        onOpenChange={setOpen}
        report={selectedExam?.report}
      />
    </>
  );
};

export default MockExamsTable;
