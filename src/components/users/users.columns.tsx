import { ColumnDef } from "@tanstack/react-table";
import { FileItem } from "./users.data";
import DataTableActions from "../tableData/DataTableActions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

type UsersColumnsOptions = {
  onUnblock?: (user: FileItem) => Promise<void> | void;
  unblockingUserId?: string | null;
};

export const UsersColumns = (
  activeTab: string,
  { onUnblock, unblockingUserId }: UsersColumnsOptions = {}
): ColumnDef<FileItem>[] => {
  const columns: ColumnDef<FileItem>[] = [
    {
      accessorKey: "name",
      header: "User",
      meta: {
        headerClassName: "w-[180px]",
        cellClassName: "w-[180px] max-w-[180px]",
      },
      cell: ({ row }) => {
        const { name, avatar } = row.original;
        return (
          <div className="flex min-w-0 items-start gap-3">
            <Avatar className="h-5 w-5 shrink-0 rounded-full">
              <AvatarImage src={avatar} alt={name} />
              <AvatarFallback >
                {name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0 whitespace-normal break-words leading-snug">
              {name}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "email",
      header: "Email",
      meta: {
        headerClassName: "w-[230px]",
        cellClassName: "w-[230px] max-w-[230px] break-words",
      },
    },
    {
      accessorKey: "phone",
      header: "Phone",
      enableSorting: false,
      meta: {
        headerClassName: "w-[125px]",
        cellClassName: "w-[125px]",
      },
    },
    {
      accessorKey: "startDate",
      header: "Start Date",
      meta: {
        headerClassName: "w-[115px]",
        cellClassName: "w-[115px]",
      },
    },
    {
      accessorKey: "channel",
      header: "Channel",
      meta: {
        headerClassName: "w-[110px]",
        cellClassName: "w-[110px] break-words",
      },
    },
    {
      header: "Action",
      meta: {
        headerClassName: "w-[90px]",
        cellClassName: "w-[90px]",
      },
      cell: ({ row }) => {
        const isBlocked = row.original.status === "blocked";
        const isDeleted = row.original.status === "deleted";

        if (activeTab === "blocked" && isBlocked && onUnblock) {
          const isUnblocking = unblockingUserId === row.original.id;

          return (
            <Button
              variant="outline"
              size="sm"
              disabled={isUnblocking}
              onClick={() => {
                void onUnblock(row.original);
              }}
            >
              {isUnblocking ? "Unblocking..." : "Unblock"}
            </Button>
          );
        }

        if (isDeleted) {
          return <DataTableActions viewPath={`/users/${row.original.id}`} />;
        }

        if (isBlocked) {
          return (
            <span className="text-red-600 font-semibold capitalize">
              {row.original.status}
            </span>
          );
        }

        return <DataTableActions viewPath={`/users/${row.original.id}`} />;
      },
    },
  ];

  // Only add End Date column if activeTab is blocked or deleted
  if (activeTab === "blocked" || activeTab === "deleted") {
    columns.splice(4, 0, {
      accessorKey: "endDate",
      header: "End Date",
      meta: {
        headerClassName: "w-[115px]",
        cellClassName: "w-[115px]",
      },
      cell: ({ row }) =>
        row.original.status === "blocked" || row.original.status === "deleted"
          ? row.original.endDate || "-"
          : null,
    });
  }

  return columns;
};
