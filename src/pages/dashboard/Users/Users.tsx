"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import type { SortingState } from "@tanstack/react-table";
import { ReusableFilterTabs } from "@/components/reusableComponents/ReusableFilterTabs";
import UsersTable from "@/components/users/usersTable";
import { FileItem } from "@/components/users/users.data";
import TableSearch from "@/components/reusableComponents/TableSearch";
import { Button } from "@/components/ui/button";
import { Download, Upload } from "iconoir-react";
import { UsersColumns } from "@/components/users/users.columns";
import API from "@/services/api";
import { toast } from "sonner";

type UsersTab = "allUsers" | "blocked" | "deleted";
type UsersPagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

const DEFAULT_PAGE = 1;
const USERS_PAGE_LIMIT = 10;
const DEFAULT_USERS_PAGINATION: UsersPagination = {
  total: 0,
  page: DEFAULT_PAGE,
  limit: USERS_PAGE_LIMIT,
  totalPages: 1,
};

const USER_API_TYPE_BY_TAB: Record<UsersTab, "ACTIVE" | "BLOCKED" | "DELETED"> = {
  allUsers: "ACTIVE",
  blocked: "BLOCKED",
  deleted: "DELETED",
};

const USER_CSV_TYPE : Record<UsersTab, "ACTIVE" | "BLOCKED" | "DELETED" | "ALL"> = {
  allUsers: "ALL",
  blocked: "BLOCKED",
  deleted: "DELETED",
};


const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const pickNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
};

const pickString = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
};

const extractFilename = (disposition: string, fallback: string) => {
  const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  return match?.[1] || fallback;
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

const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (isRecord(error) && isRecord(error.response) && isRecord(error.response.data)) {
    const message = error.response.data.message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
};

const formatDate = (value: unknown): string => {
  if (typeof value !== "string" || !value.trim()) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
};

const normalizeStatus = (item: Record<string, unknown>): FileItem["status"] => {
  if (item.isDeleted === true || item.deleted === true) {
    return "deleted";
  }

  if (item.isBlocked === true || item.blocked === true) {
    return "blocked";
  }

  const statusValue = pickString(item.status, item.userStatus, item.type);
  if (statusValue) {
    const normalized = statusValue.toLowerCase();
    if (normalized.includes("delete")) {
      return "deleted";
    }

    if (normalized.includes("block") || normalized.includes("inactive")) {
      return "blocked";
    }

    if (normalized.includes("active")) {
      return "active";
    }
  }

  return "active";
};

const normalizeChannel = (item: Record<string, unknown>): FileItem["channel"] => {
  const fcmDeviceType = Array.isArray(item.fcmToken)
    ? item.fcmToken
        .map((entry) => {
          if (!isRecord(entry)) {
            return null;
          }

          return pickString(entry.deviceType, entry.platform, entry.source);
        })
        .find(Boolean)
    : null;

  const channelValue = pickString(
    fcmDeviceType,
    item.channel,
    item.platform,
    item.loginType,
    item.deviceType,
    item.source
  );

  if (!channelValue) {
    return "Web";
  }

  const normalized = channelValue.toLowerCase();
  if (normalized.includes("ios")) {
    return "iOS";
  }

  if (normalized.includes("android")) {
    return "Android";
  }

  return "Web";
};

const resolveAvatar = (item: Record<string, unknown>): string | undefined => {
  const image = pickString(item.image, item.avatar, item.profileImage, item.photo);

  if (!image) {
    return undefined;
  }

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  const bucketBaseUrl = import.meta.env.VITE_AWS_BUCKET_PATH;
  if (bucketBaseUrl && typeof bucketBaseUrl === "string") {
    return `${bucketBaseUrl}${image}`;
  }

  return image;
};

const mapUser = (item: unknown, index: number): FileItem => {
  if (!isRecord(item)) {
    return {
      id: `user-${index}`,
      name: "Unnamed User",
      email: "-",
      phone: "-",
      startDate: "-",
      channel: "Web",
      course: "-",
      status: "active",
    };
  }

  const firstName = pickString(item.firstName, item.firstname, item.first_name);
  const lastName = pickString(item.lastName, item.lastname, item.last_name);
  const fullName = [firstName, lastName].filter(Boolean).join(" ");

  const phoneNumber = pickString(
    item.phoneNumber,
    item.mobileNumber,
    item.phone,
    item.mobile
  );
  const countryCode = pickString(item.countryCode, item.country_code, item.phoneCode);

  const endDateSource =
    item.blockedAt ?? item.deletedAt ?? item.inactiveAt ?? item.updatedAt;

  return {
    id: pickString(item._id, item.id, item.userId) ?? `user-${index}`,
    name: pickString(item.fullName, item.name, fullName, item.email) ?? "Unnamed User",
    avatar: resolveAvatar(item),
    email: pickString(item.email, item.emailAddress) ?? "-",
    phone:
      countryCode && phoneNumber ? `${countryCode}${phoneNumber}` : phoneNumber ?? "-",
    startDate: formatDate(item.createdAt ?? item.startDate ?? item.joinedAt),
    endDate: formatDate(endDateSource),
    channel: normalizeChannel(item),
    course: pickString(item.courseName) ?? "-",
    status: normalizeStatus(item),
  };
};

const extractUsers = (responseData: unknown): unknown[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  const topLevelData = responseData.data;
  if (Array.isArray(topLevelData)) {
    return topLevelData;
  }

  if (isRecord(topLevelData)) {
    if (Array.isArray(topLevelData.data)) {
      return topLevelData.data;
    }

    if (Array.isArray(topLevelData.users)) {
      return topLevelData.users;
    }
  }

  if (Array.isArray(responseData.users)) {
    return responseData.users;
  }

  return [];
};

const extractPagination = (responseData: unknown): UsersPagination => {
  if (!isRecord(responseData)) {
    return DEFAULT_USERS_PAGINATION;
  }

  const container = isRecord(responseData.data) ? responseData.data : responseData;
  const rawPagination = isRecord(container.pagination) ? container.pagination : {};

  const page = Math.max(1, Math.floor(pickNumber(rawPagination.page) ?? DEFAULT_PAGE));
  const limit = Math.max(
    1,
    Math.floor(pickNumber(rawPagination.limit) ?? USERS_PAGE_LIMIT)
  );
  const total = Math.max(0, Math.floor(pickNumber(rawPagination.total) ?? 0));
  const totalPagesFromApi = Math.floor(pickNumber(rawPagination.totalPages) ?? 0);
  const totalPages =
    totalPagesFromApi > 0 ? totalPagesFromApi : Math.max(1, Math.ceil(total / limit));

  return {
    total,
    page,
    limit,
    totalPages: Math.max(1, totalPages),
  };
};

const Users = () => {
  const importFileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<UsersTab>("allUsers");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(DEFAULT_PAGE);
  const [pagination, setPagination] = useState<UsersPagination>(
    DEFAULT_USERS_PAGINATION
  );
  const [data, setData] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [downloadingSample, setDownloadingSample] = useState(false);
  const [importingUsers, setImportingUsers] = useState(false);
  const [unblockingUserId, setUnblockingUserId] = useState<string | null>(null);

  const handleTabChange = useCallback((value: string) => {
    if (value === "allUsers" || value === "blocked" || value === "deleted") {
      setActiveTab(value);
      return;
    }

    setActiveTab("allUsers");
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);

      const type = USER_API_TYPE_BY_TAB[activeTab];

      const sortEntry = (sorting && sorting[0]) || null;
      const sortBy = sortEntry ? sortEntry.id : undefined;
      const sortOrder = sortEntry ? (sortEntry.desc ? "desc" : "asc") : undefined;

      const response = await API.get("/admin/users", {
        params: {
          page: currentPage,
          limit: USERS_PAGE_LIMIT,
          search: debouncedSearch.trim(),
          type,
          sortBy,
          sortOrder,
        },
      });

      const nextPagination = extractPagination(response.data as unknown);
      const users = extractUsers(response.data as unknown);
      setPagination(nextPagination);

      if (currentPage > nextPagination.totalPages) {
        setCurrentPage(nextPagination.totalPages);
        return;
      }

      setData(users.map(mapUser));
    } catch (error) {
      console.error("Failed to fetch /admin/users:", error);
      setData([]);
      setPagination(DEFAULT_USERS_PAGINATION);
      toast.error("Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [activeTab, currentPage, debouncedSearch, sorting]);

  useEffect(() => {
    // Reset to first page when sorting changes
    setCurrentPage(DEFAULT_PAGE);
  }, [sorting]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(DEFAULT_PAGE);
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    setCurrentPage(DEFAULT_PAGE);
  }, [activeTab]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleUnblockUser = useCallback(
    async (user: FileItem) => {
      if (!user.id) {
        return;
      }

      try {
        setUnblockingUserId(user.id);

        await API.put("/admin/users-by-id", null, {
          params: {
            status: "ACTIVE",
            userId: user.id,
          },
        });

        toast.success("User unblocked successfully.");
        await fetchUsers();
      } catch (error) {
        console.error("Failed to update /admin/users-by-id status:", error);
        toast.error("Failed to unblock user.");
      } finally {
        setUnblockingUserId(null);
      }
    },
    [fetchUsers]
  );

  const handleExportCsv = useCallback(async () => {
    try {
      setExportingCsv(true);
      const response = await API.get("/admin/users-csv", {
        params: {
          search: search.trim(),
          type: USER_CSV_TYPE[activeTab] 
        },
        responseType: "blob",
      });

      const disposition =
        (response.headers?.["content-disposition"] as string | undefined) ||
        (response.headers?.["Content-Disposition"] as string | undefined) ||
        "";

      const filename = extractFilename(disposition, "users.csv");
      const url = window.URL.createObjectURL(response.data as Blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success("Users CSV exported successfully.");
    } catch (error) {
      console.error("Failed to export /admin/users-csv:", error);
      toast.error("Failed to export users CSV.");
    } finally {
      setExportingCsv(false);
    }
  }, [search, activeTab]);

  const handleDownloadSample = useCallback(async () => {
    try {
      setDownloadingSample(true);

      const response = await API.get("/admin/import-user", {
        responseType: "blob",
      });

      const disposition =
        (response.headers?.["content-disposition"] as string | undefined) ||
        (response.headers?.["Content-Disposition"] as string | undefined) ||
        "";

      const filename = extractFilename(disposition, "sample-users.csv");
      const url = window.URL.createObjectURL(response.data as Blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success("Sample user CSV downloaded successfully.");
    } catch (error) {
      console.error("Failed to download /admin/import-user sample:", error);
      toast.error(getApiErrorMessage(error, "Failed to download sample user CSV."));
    } finally {
      setDownloadingSample(false);
    }
  }, []);

  const handleImportClick = useCallback(() => {
    importFileInputRef.current?.click();
  }, []);

  const handleImportFileChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0] || null;
      event.target.value = "";

      if (!file) {
        return;
      }

      const isCsv =
        file.type === "text/csv" || file.name.toLowerCase().endsWith(".csv");

      if (!isCsv) {
        toast.error("Only CSV files are allowed.");
        return;
      }

      try {
        setImportingUsers(true);

        const formData = new FormData();
        formData.append("file", file);

        await API.post("/admin/import-user", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        toast.success("Users imported successfully.");
        await fetchUsers();
      } catch (error) {
        console.error("Failed to import /admin/import-user CSV:", error);
        toast.error(getApiErrorMessage(error, "Failed to import users CSV."));
      } finally {
        setImportingUsers(false);
      }
    },
    [fetchUsers]
  );

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-black text-lg md:text-2xl font-bold md:leading-[46px]">
        Users
      </h2>

      <div className="flex justify-between items-center flex-wrap gap-3">
        <ReusableFilterTabs
          value={activeTab}
          defaultValue="allUsers"
          onValueChange={handleTabChange}
          tabs={[
            { value: "allUsers", label: "All Users" },
            { value: "blocked", label: "Blocked Users" },
            { value: "deleted", label: "Deleted Users" },
          ]}
        />

        <div className="flex gap-1 md:gap-3 items-center flex-wrap">
          <TableSearch value={search} onChange={setSearch} />
          <Button
            variant="outline"
            className="h-[44px] flex border-paragraph text-paragraph items-center gap-1 md:gap-2 !text-xs"
            onClick={handleDownloadSample}
            disabled={downloadingSample}
          >
            <Download className="w-4 h-4" />
            {downloadingSample ? "Downloading..." : "Sample User"}
          </Button>
          <Button
            variant="secondary"
            className="h-[44px] flex items-center gap-1 md:gap-2"
            onClick={handleImportClick}
            disabled={importingUsers}
          >
           <Download className="w-4 h-4" />
            {importingUsers ? "Importing..." : "Import"}
          </Button>
          <Button
            variant="secondary"
            className="h-[44px] flex items-center gap-1 md:gap-2"
            onClick={handleExportCsv}
            disabled={exportingCsv}
          >
             <Upload className="w-4 h-4" />
            {exportingCsv ? "Exporting..." : "Export"}
          </Button>
        </div>
      </div>
      <input
        ref={importFileInputRef}
        type="file"
        className="hidden"
        accept=".csv"
        onChange={handleImportFileChange}
      />

      <UsersTable
        data={data}
        columns={UsersColumns(activeTab, {
          onUnblock: handleUnblockUser,
          unblockingUserId,
        })}
        isLoading={loading}
        manualSorting={true}
        sorting={sorting}
        onSortingChange={setSorting}
      />

      {pagination.totalPages > 1 && (
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between pt-1">
          <div className="text-paragraph text-xs font-medium">
            Showing {data.length} results of {pagination.total.toLocaleString()}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={loading || currentPage <= 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              className="px-3 py-1 border-none text-paragraph text-sm font-medium"
            >
              Prev
            </Button>

            {getPageNumbers(currentPage, pagination.totalPages).map((page, index) => {
              if (page === "ellipsis") {
                return (
                  <span key={`ellipsis-${index}`} className="px-2 text-gray-500">
                    ...
                  </span>
                );
              }

              const pageNumber = page as number;
              const isActive = currentPage === pageNumber;

              return (
                <Button
                  key={pageNumber}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  disabled={loading}
                  onClick={() => setCurrentPage(pageNumber)}
                  className={`px-3 py-1 min-w-[32px] rounded-md text-sm font-medium ${
                    isActive
                      ? "bg-[#4c8dea] text-white hover:bg-[#4c8dea]"
                      : "bg-white hover:bg-gray-100"
                  }`}
                >
                  {pageNumber}
                </Button>
              );
            })}

            <Button
              variant="outline"
              size="sm"
              disabled={loading || currentPage >= pagination.totalPages}
              onClick={() =>
                setCurrentPage((prev) => Math.min(pagination.totalPages, prev + 1))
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

export default Users;
