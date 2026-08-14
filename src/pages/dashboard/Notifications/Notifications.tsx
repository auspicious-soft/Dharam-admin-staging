// src/pages/Notifications.tsx
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { DataTable } from "@/components/tableData/DataTable";
import { NotificationsColumns } from "@/components/notifications/notifications.column";
import { useEffect, useState, useCallback } from "react";
import { getNotifications, deleteNotification } from "@/components/notifications/notifications.api";
import { NotificationsType } from "@/components/notifications/notifications.type";
import { toast } from "sonner";

// ✅ Typed API response
type NotificationApi = {
  _id: string;
  title: string;
  description: string;
  courseId: string;
  type: string;
  isSent: boolean;
  sentOn: string;
  createdAt: string;
  timeZone: string;
};

const LIMIT = 10;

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

const Notifications = () => {
  const navigate = useNavigate();

  const [selectedCourse, setSelectedCourse] = useState("");
  const [data, setData] = useState<NotificationsType[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    totalPages: number;
    totalCount: number;
    next: boolean;
    previous: boolean;
  } | null>(null);

  const handleCourseChange = (courseId: string) => {
    setSelectedCourse(courseId);
    setCurrentPage(1);
  };

  const fetchNotifications = useCallback(async (courseId: string, page: number) => {
    if (!courseId) {
      setData([]);
      setPagination(null);
      return;
    }

    try {
      setLoading(true);

      const res = await getNotifications(courseId, page, LIMIT);
      const list: NotificationApi[] = res?.data?.data || res?.data || res || [];
      const apiPagination = res?.data?.pagination;

      const formattedData: NotificationsType[] = list.map((item: NotificationApi) => ({
        id: item._id,
        date: item.createdAt || "",
        subject: item.title,
        text: item.description,
        isSent: item.isSent,
        sentOn: item.sentOn || "",
      }));

      setData(formattedData);
      setPagination(
        apiPagination
          ? {
              page: Number(apiPagination.page ?? page),
              limit: Number(apiPagination.limit ?? LIMIT),
              totalPages: Number(apiPagination.totalPages ?? 1),
              totalCount: Number(apiPagination.totalCount ?? formattedData.length),
              next: Boolean(apiPagination.next),
              previous: Boolean(apiPagination.previous),
            }
          : null
      );
    } catch (error) {
      console.error("Error fetching notifications:", error);
      setData([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedCourse) {
      setData([]);
      setPagination(null);
      setCurrentPage(1);
      return;
    }

    fetchNotifications(selectedCourse, currentPage);
  }, [selectedCourse, currentPage, fetchNotifications]);

  const totalPages = pagination?.totalPages ? Math.max(1, pagination.totalPages) : 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (pagination && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, pagination, totalPages]);

  // ✅ Delete handler
  const handleDelete = async (id: string) => {
    try {
      await deleteNotification(id, selectedCourse);
      toast.success("Notification deleted successfully");
      if (selectedCourse) {
        fetchNotifications(selectedCourse, currentPage);
      }
    } catch (error) {
      console.error("Delete failed:", error);
      toast.error("Failed to delete notification");
    }
  };
 
  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex justify-between flex-col lg:flex-row gap-4 items-center">
        <h2 className="text-2xl font-bold w-full lg:w-auto">Notifications</h2>

        <div className="flex flex-wrap flex-1 w-full gap-2 lg:gap-4 lg:justify-end">
          <CourseSelect value={selectedCourse} onChange={handleCourseChange} />

          <Button
            variant="secondary"
            className="h-[44px]"
            onClick={() => navigate("/notifications/add-notification")}
          >
            Add New
          </Button>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <p className="text-paragraph text-sm">Loading Notifications...</p>
      )}

      {/* Empty */}
      {!loading && data.length === 0 && (
        <p className="text-paragraph text-sm">No Notifications found.</p>
      )}

      {/* Table */}
      {!loading && data.length > 0 && (
        <>
          <DataTable
            columns={NotificationsColumns(handleDelete)}
            data={data}
          />

          {pagination && pagination.totalPages > 1 && (
            <div className="flex flex-col lg:flex-row gap-4 items-center justify-between pt-1">
              <div className="text-paragraph text-xs font-medium">
                Showing {data.length} results of {pagination.totalCount}
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safeCurrentPage <= 1}
                  onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  className="px-3 py-1 border-none text-paragraph text-sm font-medium"
                >
                  Prev
                </Button>

                {getPageNumbers(safeCurrentPage, totalPages).map((page, index) => {
                  if (page === "ellipsis") {
                    return (
                      <span key={`ellipsis-${index}`} className="px-2 text-gray-500">
                        ...
                      </span>
                    );
                  }

                  const pageNumber = page as number;
                  const isActive = safeCurrentPage === pageNumber;

                  return (
                    <Button
                      key={pageNumber}
                      variant={isActive ? "default" : "outline"}
                      size="sm"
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
                  disabled={safeCurrentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                  }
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
  );
};

export default Notifications;