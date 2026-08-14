import { DataTable } from "@/components/tableData/DataTable";
import { ColumnDef } from "@tanstack/react-table";

type ExamResult = {
  user: string;
  examName: string;
  examType: "Mock" | "Practice" | "Final";
  score: string;
  timeTaken: string;
  dateTime: string;
};

export type DashboardExamDataItem = {
  _id?: string;
  attemptNumber?: number;
  currentStatus?: string;
  correct?: number;
  incorrect?: number;
  unanswered?: number;
  overallPercentage?: number;
  timeTaken?: string | null;
  createdAt?: string;
  updatedAt?: string;
  course?: string;
  userName?: string;
  examName?: string;
};

const columns: ColumnDef<ExamResult>[] = [
  { accessorKey: "user", header: "User", enableSorting: false, },
  { accessorKey: "examName", header: "Exam Name", enableSorting: false, },
  { accessorKey: "examType", header: "Exam Type", enableSorting: false, },
  { accessorKey: "score", header: "Score", enableSorting: false, }, 
  { accessorKey: "timeTaken", header: "Time Taken", enableSorting: false, },
  { accessorKey: "dateTime", header: "Date / Time", enableSorting: false, },
];

type Props = {
  examData?: DashboardExamDataItem[] | null;
  isLoading?: boolean;
};

const formatDateTime = (value?: string) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${day}/${month}/${year} - ${hours}:${minutes}`;
};

const formatScore = (item: DashboardExamDataItem) => {
  if (typeof item.overallPercentage === "number" && Number.isFinite(item.overallPercentage)) {
    return `${Math.round(item.overallPercentage * 100) / 100}%`;
  }

  const correct = Math.max(0, Number(item.correct ?? 0));
  const incorrect = Math.max(0, Number(item.incorrect ?? 0));
  const unanswered = Math.max(0, Number(item.unanswered ?? 0));
  const total = correct + incorrect + unanswered;

  if (total > 0) {
    const percentage = Math.round((correct / total) * 10000) / 100;
    return `${percentage}%`;
  }

  return "0%";
};

const TableDashboard = ({ examData, isLoading = false }: Props) => {
  const mappedRows: ExamResult[] =
    examData && examData.length > 0
      ? examData.map((item) => ({
          user: item.userName?.trim() || "-",
          examName: item.examName?.trim() || "-",
          examType: "Mock",
          score: formatScore(item),
          timeTaken: item.timeTaken?.trim() || "-",
          dateTime: formatDateTime(item.updatedAt ?? item.createdAt),
        }))
      : [];

  return <DataTable columns={columns} data={mappedRows} isLoading={isLoading} loadingText="Loading exam data..." />;
};

export default TableDashboard;
