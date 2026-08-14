import { DataTable } from "@/components/tableData/DataTable";
import { RoleUser, rolesColumns } from "./roles.columns";
import { useMemo } from "react";

interface RolesTableProps {
  data: RoleUser[];
  isLoading?: boolean;
  onDelete?: (id: string) => Promise<void> | void;
  canView?: (user: RoleUser) => boolean;
  canDelete?: (user: RoleUser) => boolean;
  accessOptions?: string[];
}

const RolesTable = ({
  data,
  isLoading = false,
  onDelete,
  canView,
  canDelete,
  accessOptions,
}: RolesTableProps) => {
  const columns = useMemo(
    () => rolesColumns({ onDelete, canView, canDelete, accessOptions }),
    [onDelete, canView, canDelete, accessOptions]
  );

  return <DataTable columns={columns} data={data} isLoading={isLoading} />;
};

export default RolesTable;
