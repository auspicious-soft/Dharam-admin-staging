import { ColumnDef } from "@tanstack/react-table";
import { TicketsType } from "./tickets.type";
import { Button } from "../ui/button";

export const TicketsColumns = (
  openComment: (comment: string, title?: string) => void,
  onResolve: (id: string) => void,
  resolvingTicketId?: string | null
): ColumnDef<TicketsType>[] => [
  {
    accessorKey: "ticketNumber",
    header: "Ticket Number",
    enableSorting: true,
  },
  {
    accessorKey: "date",
    header: "Date",
    enableSorting: true,
  },
    {
    accessorKey: "reportedBy",
    header: "Reported By",
    enableSorting: true,
  },
      { 
    accessorKey: "email",
    header: "Email",
    enableSorting: true,
  },
  {
    accessorKey: "category",
    header: "Category",
    enableSorting: true,
  },
{
  accessorKey: "comments",
  header: "Comments",
  enableSorting: true,
  cell: ({ row }) => (
 <Button
        variant="link"
        className="text-primary_blue"
        onClick={() => openComment(row.original.comments, "User Comment")}
      >
        View
      </Button>
  ),
},
  {
    accessorKey: "resolvedAt",
    header: "Resolved At",
    enableSorting: true,
  },
  {
    accessorKey: "resolvedComments",
    header: "Admin Comment",
    enableSorting: true,
    cell: ({ row }) =>
      row.original.resolvedComments ? (
        <Button
          variant="link"
          className="text-primary_blue"
          onClick={() =>
            openComment(row.original.resolvedComments, "Admin Comment")
          }
        >
          View
        </Button>
      ) : (
        <span className="text-sm text-paragraph">-</span>
      ),
  },
  {
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
  },
{
  header: "Action",
  cell: ({ row }) => {
    if (row.original.status === "Resolved") return null;
    const isResolving = resolvingTicketId === row.original.id;

    return (
      <Button
        className="h-[34px] rounded-xl !px-4 !py-2"
        disabled={Boolean(resolvingTicketId)}
        onClick={() => onResolve(row.original.id)}
      >
        {isResolving ? "Resolving..." : "Resolve"}
      </Button>
    );
  },
},
];
