import { DataTable } from "@/components/tableData/DataTable";
import { FileItem } from "./uploadFiles.data";
import { ColumnDef } from "@tanstack/react-table";

type Props = {
  data: FileItem[];
  columns: ColumnDef<FileItem>[];
  pageSize?: number;
  isLoading?: boolean;
};

const UploadFileTable = ({ data, columns, pageSize, isLoading }: Props) => {
  return (
    <DataTable
      data={data}
      columns={columns}
      pageSize={pageSize}
      isLoading={isLoading}
      loadingText="Loading files..."
    />
  );
};

export default UploadFileTable;
