"use client";

import { DataTable } from "@/components/tableData/DataTable";
import { TemplatesColumns } from "./templates.columns";
import { ItemPurchased } from "./templates.type";
import { Button } from "@/components/ui/button";
import { CertificatesPagination } from "../CertificatesTab/CertificatesTable";

type TemplatesTableProps = {
  data: ItemPurchased[];
  isLoading?: boolean;
  pagination?: CertificatesPagination;
  onPageChange?: (page: number) => void;
  onEdit: (row: ItemPurchased) => void;
  onDelete: (row: ItemPurchased) => Promise<void> | void;
};

const getPageNumbers = (currentPage: number, totalPages: number) => {
  const pages: (number | string)[] = [];
  const showEllipsisThreshold = 7;

  if (totalPages <= showEllipsisThreshold) {
    for (let page = 1; page <= totalPages; page += 1) {
      pages.push(page);
    }
  } else {
    pages.push(1);

    if (currentPage <= 3) {
      pages.push(2, 3, 4);
      pages.push("ellipsis");
      pages.push(totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push("ellipsis");
      pages.push(totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push("ellipsis");
      pages.push(currentPage - 1, currentPage, currentPage + 1);
      pages.push("ellipsis");
      pages.push(totalPages);
    }
  }

  return pages;
};
 
const TemplatesTable = ({
  data,
  isLoading = false,
  pagination,
  onPageChange,
  onEdit,
  onDelete,
}: TemplatesTableProps) => {
  return (
    <div className="flex flex-col gap-4">
      <DataTable
        data={data}
        pageSize={1000}
        isLoading={isLoading}
        loadingText="Loading templates..."
        columns={TemplatesColumns({ onEdit, onDelete })}
      />
      {pagination && onPageChange && (
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between pt-1">
          <div className="text-paragraph text-xs font-medium">
            Showing {data.length} results of {pagination.total.toLocaleString()}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={isLoading || pagination.page <= 1}
              onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
              className="px-3 py-1 border-none text-paragraph text-sm font-medium"
            >
              Prev
            </Button>

            {getPageNumbers(pagination.page, Math.max(1, pagination.totalPages)).map(
              (page, index) => {
                if (page === "ellipsis") {
                  return (
                    <span key={`ellipsis-${index}`} className="px-2 text-gray-500">
                      ...
                    </span>
                  );
                }

                const pageNumber = page as number;
                const isActive = pagination.page === pageNumber;

                return (
                  <Button
                    key={pageNumber}
                    variant={isActive ? "default" : "outline"}
                    size="sm"
                    disabled={isLoading}
                    onClick={() => onPageChange(pageNumber)}
                    className={`px-3 py-1 min-w-[32px] rounded-md text-sm font-medium ${
                      isActive
                        ? "bg-[#4c8dea] text-white hover:bg-[#4c8dea]"
                        : "bg-white hover:bg-gray-100"
                    }`}
                  >
                    {pageNumber}
                  </Button>
                );
              }
            )}

            <Button
              variant="outline"
              size="sm"
              disabled={isLoading || pagination.page >= pagination.totalPages}
              onClick={() =>
                onPageChange(
                  Math.min(
                    Math.max(1, pagination.totalPages),
                    pagination.page + 1,
                  ),
                )
              }
              className="px-3 py-1 border-none text-paragraph text-sm font-medium"
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TemplatesTable;
