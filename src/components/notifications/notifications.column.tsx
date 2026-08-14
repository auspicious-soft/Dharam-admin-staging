// src/components/notifications/notifications.column.tsx
import { ColumnDef } from "@tanstack/react-table";
import DataTableActions from "../tableData/DataTableActions";
import { NotificationsType } from "./notifications.type";

// ✅ Format ISO date → "31-03-2026"
const formatDate = (dateStr: string): string => {
  if (!dateStr) return "—";
  try {
    const [year, month, day] = dateStr.split("T")[0].split("-");
    if (!year || !month || !day) return dateStr;
    return `${day}-${month}-${year}`;
  } catch {
    return dateStr;
  }
};

const formatDateTimeLocal = (dateStr: string): string => {
  if (!dateStr) return "—";

  try {
    const parsed = new Date(dateStr);
    if (Number.isNaN(parsed.getTime())) {
      return dateStr;
    }

    const day = String(parsed.getDate()).padStart(2, "0");
    const month = String(parsed.getMonth() + 1).padStart(2, "0");
    const year = parsed.getFullYear();
    const hours = String(parsed.getHours()).padStart(2, "0");
    const minutes = String(parsed.getMinutes()).padStart(2, "0");

    return `${day}-${month}-${year} ${hours}:${minutes}`;
  } catch {
    return dateStr;
  }
};

// ✅ Compare full ISO datetime
// ✅ Accept onDelete as a function param (like TicketsColumns pattern)
export const NotificationsColumns = (
  onDelete: (id: string) => void
): ColumnDef<NotificationsType>[] => [
  {
    accessorKey: "date",
    header: "Date",
    enableSorting: true,
    cell: ({ row }) => <span>{formatDate(row.original.date)}</span>,
  },
  {
    accessorKey: "subject",
    header: "Subject",
  },
  {
    accessorKey: "text",
    header: "Text",
  },
  {
    id: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => {
      if (row.original.isSent) {
        return <span>Sent</span>;
      }

      return <span>{formatDateTimeLocal(row.original.sentOn || "")}</span>;
    },
  },
  {
    header: "Action",
    cell: ({ row }) => (
      <DataTableActions
        onDelete={() => onDelete(row.original.id)}
      />
    ),
  },
];
