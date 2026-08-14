"use client";

import { useState, useMemo } from "react";
import { DataTable } from "@/components/tableData/DataTable";
import { ExamsItem } from "./exams.data";
import { ColumnDef, CellContext } from "@tanstack/react-table";
import ViewReportDialog, { ReportData } from "../ViewReportDialog";
import { Button } from "@/components/ui/button";

type Props = {
  data: ExamsItem[];
  columns: ColumnDef<ExamsItem>[];
  isLoading?: boolean;
};

const ExamsTable = ({ data, columns, isLoading = false }: Props) => {
  const [open, setOpen] = useState(false);
  const [selectedExam, setSelectedExam] = useState<ExamsItem | null>(null);

  const selectedReport: ReportData | undefined = selectedExam
    ? {
        score: Math.max(0, Math.round(selectedExam.overallPercentage ?? 0)),
        timeSpent: selectedExam.timeTaken || "-",
        correct: selectedExam.correct ?? 0,
        incorrect: selectedExam.incorrect ?? 0,
        unanswered: selectedExam.unanswered ?? 0,
        domains: selectedExam.domains ?? [],
        remarks: selectedExam.remarks ?? [],
      }
    : undefined;

  // Wrap columns so we can inject onView handler
  const enhancedColumns = useMemo(() => {
    return columns.map((col) => {
      if (col.header === "Action") {
        return {
          ...col,
          cell: (context: CellContext<ExamsItem, unknown>) =>
            context.row.original.status === "Completed" ? (
              <Button
                onClick={() => {
                  setSelectedExam(context.row.original);
                  setOpen(true);
                }}
                className="h-[34px] text-sm rounded-xl !px-4 !py-2"
              >
                View Report
              </Button>
            ) : null,
        };
      }
      return col;
    });
  }, [columns]);

  return (
    <>
      <DataTable data={data} columns={enhancedColumns} isLoading={isLoading} />

      <ViewReportDialog
        open={open}
        onOpenChange={setOpen}
        report={selectedReport}
        file={selectedExam}
      />
    </>
  );
};

export default ExamsTable;
