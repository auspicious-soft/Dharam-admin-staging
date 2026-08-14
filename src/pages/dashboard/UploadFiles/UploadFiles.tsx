"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { ReusableFilterTabs } from "@/components/reusableComponents/ReusableFilterTabs";
import UploadFileTable from "@/components/uploadFiles/uploadFileTable";
import { uploadFilesColumns } from "@/components/uploadFiles/uploadFiles.columns";
import TableSearch from "@/components/reusableComponents/TableSearch";
import FilePreviewDialog from "@/components/uploadFiles/FilePreviewDialog";
import UploadFileDialog from "@/components/uploadFiles/uploadFileDialog";
import { getUploadFiles, deleteUploadFile } from "@/components/uploadFiles/uploadFiles";
import type {
  FileItem,
  UploadFilesPagination,
} from "@/components/uploadFiles/uploadFiles.data";
import { Button } from "@/components/ui/button";
import { Upload } from "iconoir-react";
import { toast } from "sonner";

const UPLOAD_FILES_PAGE_LIMIT = 10;

const DEFAULT_UPLOAD_FILES_PAGINATION: UploadFilesPagination = {
  totalCount: 0,
  totalPages: 1,
  page: 1,
  limit: UPLOAD_FILES_PAGE_LIMIT,
  next: false,
  previous: false,
};

const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: unknown } } }
    ).response;
    const backendMessage = response?.data?.message;
    if (typeof backendMessage === "string" && backendMessage.trim().length > 0) {
      return backendMessage;
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
};

const UploadFiles = () => {
  const [activeTab, setActiveTab] = useState("all");
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<UploadFilesPagination>(
    DEFAULT_UPLOAD_FILES_PAGINATION
  );

  const fetchFiles = useCallback(async () => {
    try {
      setLoading(true);

      const type =
        activeTab === "all"
          ? "All"
          : activeTab === "videos"
          ? "Video"
          : activeTab === "images"
          ? "Image"
          : "File";

      const data = await getUploadFiles(
        type,
        search,
        currentPage,
        UPLOAD_FILES_PAGE_LIMIT
      );
      setFiles(data.files);
      setPagination(data.pagination);

      if (currentPage > data.pagination.totalPages) {
        setCurrentPage(data.pagination.totalPages);
      }
    } catch (error) {
      console.error("Error fetching files", error);
      toast.error(getApiErrorMessage(error, "Failed to load files."));
    } finally {
      setLoading(false);
    }
  }, [activeTab, currentPage, search]);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  const handleDelete = async (id: string) => {
    try {
      await deleteUploadFile(id);
      toast.success("File deleted successfully");
      fetchFiles();
    } catch (error) {
      console.error(error);
      toast.error(getApiErrorMessage(error, "Failed to delete file."));
    }
  };

  const filteredData = useMemo(() => {
    return files.filter(
      (item) => activeTab === "all" || item.fileType === activeTab
    );
  }, [files, activeTab]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  return (
    <>
      <div className="flex flex-col gap-4">
        <h2 className="text-black text-lg md:text-2xl font-bold nd:leading-[46px]">
          Upload Files
        </h2>

        <div className="flex justify-between items-center flex-wrap gap-3">
          <ReusableFilterTabs
            value={activeTab}
            defaultValue="all"
            onValueChange={handleTabChange}
            tabs={[
              { value: "all", label: "All" },
              { value: "videos", label: "Videos" }, 
              { value: "files", label: "Files" },
              { value: "images", label: "Images" },
            ]}
          />

          <div className="flex gap-1 md:gap-3 items-center">
            <TableSearch value={search} onChange={handleSearchChange} />

            <Button
              variant="secondary"
              className="h-[44px] flex items-center gap-2"
              onClick={() => setUploadOpen(true)}
            >
              <Upload />
              Upload File
            </Button>

            <UploadFileDialog
              open={uploadOpen}
              setOpen={setUploadOpen}
              onSuccess={fetchFiles}
            />
          </div>
        </div>

        {/* Empty */}
        {!loading && filteredData.length === 0 && (
          <p className="text-paragraph text-sm">No files found.</p>
        )}

        {/* Table */}
        {(loading || filteredData.length > 0) && (
          <>
            <UploadFileTable
              data={filteredData}
              pageSize={UPLOAD_FILES_PAGE_LIMIT}
              isLoading={loading}
              columns={uploadFilesColumns(
                (file) => {
                  setSelectedFile(file);
                  setOpen(true);
                },
                handleDelete
              )}
            />

            {!loading && pagination.totalPages > 1 && (
              <div className="flex flex-col lg:flex-row gap-4 items-center justify-between pt-1">
                <div className="text-paragraph text-xs font-medium">
                  Page {pagination.page} of {pagination.totalPages} -{" "}
                  {pagination.totalCount.toLocaleString()} total
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    disabled={loading || !pagination.previous}
                    className="px-3 py-1 border-none text-paragraph text-sm font-medium"
                  >
                    Prev
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.min(pagination.totalPages, prev + 1)
                      )
                    }
                    disabled={loading || !pagination.next}
                    className="px-3 py-1 border-none text-paragraph text-sm font-medium"
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <FilePreviewDialog
        open={open}
        onOpenChange={setOpen}
        file={selectedFile}
      />
    </>
  );
};

export default UploadFiles;
