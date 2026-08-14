import { ColumnDef } from "@tanstack/react-table";
import { ExamsItem } from "./exams.data";
import { Button } from "@/components/ui/button";

export const ExamsColumns = (
  onView: (exam: ExamsItem) => void
): ColumnDef<ExamsItem>[] => [
  {
    accessorKey: "examName",
    header: "Exam Name",
  },
  {
    accessorKey: "courseName",
    header: "Course Name",
    cell: ({ row }) => row.original.courseName || "-",
  },
  {
    accessorKey: "date",
    header: "Date",
  },
  {
    accessorKey: "timeTaken",
    header: "Time Taken",
  },
  {
    accessorKey: "attemptNumber",
    header: "Attempt Number",
  },
  {
    accessorKey: "score",
    header: "Score",
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.original.status;
      const isCompleted = status === "Completed";

      return (
        <span
          className={`text-sm font-medium italic ${
            isCompleted ? "text-[#6aa56d]" : "text-[#d25a5a]"
          }`}
        >
          {status}
        </span>
      );
    },
  },

  {
    header: "Action",
    cell: ({ row }) =>
      row.original.status === "Completed" ? (
        <Button
          onClick={() => onView(row.original)}
          className="h-[44px]"
        >
          View Report
        </Button>
      ) : null,
  },
];
