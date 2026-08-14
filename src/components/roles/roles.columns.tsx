import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import DataTableActions from "../tableData/DataTableActions";

export type RoleUser = {
  id: string;
  name: string;
  role: string;
  access: string[];
  status: "Active" | "Inactive";
  firstName?: string;
  lastName?: string;
  email?: string;
  countryCode?: string;
  phoneNumber?: string;
  image?: string;
};

type RolesColumnsOptions = {
  onDelete?: (id: string) => Promise<void> | void;
  canView?: (user: RoleUser) => boolean;
  canDelete?: (user: RoleUser) => boolean;
  accessOptions?: string[];
};

export const rolesColumns = ({
  onDelete,
  canView,
  canDelete,
  accessOptions,
}: RolesColumnsOptions = {}): ColumnDef<RoleUser>[] => [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "email", header: "Email" },
  { accessorKey: "role", header: "Role" },
  {
    accessorKey: "access",
    header: "Access",
    cell: ({ row }) => (
      <div className="flex gap-[6px] flex-wrap">
        {row.original.access.map((item, index) => (
          <Badge
            key={index}
            variant="secondary"
            className="pr-2 py-[4px] !bg-paragraph rounded-[5px] !text-white text-xs font-light"
          >
            {item}
          </Badge>
        ))}
      </div>
    ),
    enableSorting: false,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <span
        className={`font-medium ${
          row.original.status === "Active" ? "text-paragraph" : "text-paragraph"
        }`}
      >
        {row.original.status}
      </span>
    ),
    enableSorting: false,
  },
  {
    header: "Action",
    cell: ({ row }) => {
      const user = row.original;
      const allowView = canView ? canView(user) : true;
      const allowDelete = onDelete
        ? canDelete
          ? canDelete(user)
          : true
        : false;

      return (
        <DataTableActions
          viewPath={allowView ? `/roles/${user.id}` : undefined}
          viewState={allowView ? { user, accessOptions } : undefined}
          onDelete={allowDelete ? () => onDelete?.(user.id) : undefined}
        />
      );
    },
  },
];
