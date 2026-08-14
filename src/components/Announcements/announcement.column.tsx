// src/components/Announcements/announcements.column.tsx
import { ColumnDef } from "@tanstack/react-table";
import DataTableActions from "../tableData/DataTableActions";
import { AnnouncementType } from "./announcement.type";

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
const isDatePassed = (dateStr: string): boolean => {
  if (!dateStr) return false;
  try {
    const target = new Date(dateStr);
    const now = new Date();
    return target <= now;
  } catch {
    return false;
  }
};

export const AnnouncementsColumns = (
  onDelete: (id: string) => void
): ColumnDef<AnnouncementType>[] => [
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
      const { isSent, sentOn } = row.original;

      if (isSent || isDatePassed(sentOn)) {
        return <span className="">Sent</span>;
      }

      return (
        <span className="">
          {formatDateTimeLocal(sentOn || "")}
        </span>
      );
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