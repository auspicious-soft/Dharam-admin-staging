import CourseSelect from "@/components/reusableComponents/CourseSelect";
import TableSearch from "@/components/reusableComponents/TableSearch";
import { DataTable } from "@/components/tableData/DataTable";
import { TicketsColumns } from "@/components/Tickets/tickets.column";
import { useCallback, useEffect, useState } from "react";
import {
  getReportedProblems,
  resolveReportedProblem,
  ReportedProblemItem,
  TicketsPagination,
  updateSendReportEmail,
} from "./tickets.api";
import { TicketsType } from "@/components/Tickets/tickets.type";
import TicketsCommentDialog from "@/components/Tickets/TicketsCommentDialog";
import { toast } from "sonner";
import { SwitchOrignial } from "@/components/ui/switchorignial";
import { Label } from "@/components/ui/label";
import TicketsConfirmDialog from "@/components/dialogs/TicketsConfirmDialog";
import { Button } from "@/components/ui/button";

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

const Tickets = () => {
  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("");
  const [tickets, setTickets] = useState<TicketsType[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [pagination, setPagination] = useState<TicketsPagination>({
    totalCount: 0,
    totalPages: 1,
    page: 1,
    limit: 10,
    next: false,
    previous: false,
  });
  const [sendReportEmail, setSendReportEmail] = useState(false);
  const [isUpdatingSendReportEmail, setIsUpdatingSendReportEmail] =
    useState(false);

  const [commentDialog, setCommentDialog] = useState(false);
  const [selectedComment, setSelectedComment] = useState<string | null>(null);
  const [selectedCommentTitle, setSelectedCommentTitle] =
    useState("User Comment");

  const [open, setOpen] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [resolvingTicketId, setResolvingTicketId] = useState<string | null>(
    null,
  );
  const [resolvedComments, setResolvedComments] = useState("");

  const handleResolveClick = (id: string) => {
    if (resolvingTicketId) {
      return;
    }

    setSelectedTicketId(id);
    setResolvedComments("");
    setOpen(true);
  };

  const handleDelete = async () => {
    if (!selectedTicketId) return;
    const ticketId = selectedTicketId;

    try {
      setResolvingTicketId(ticketId);
      const response = await resolveReportedProblem(
        ticketId,
        sendReportEmail,
        resolvedComments.trim(),
      );

      setTickets((prev) =>
        prev.map((ticket) =>
          ticket.id === ticketId
            ? {
                ...ticket,
                status: "Resolved",
                resolvedAt: new Date().toLocaleString(),
                resolvedComments: resolvedComments.trim(),
              }
            : ticket,
        ),
      );
      if (typeof response.sendReportEmail === "boolean") {
        setSendReportEmail(response.sendReportEmail);
      }

      toast.success("Ticket resolved successfully");

      setOpen(false);
      setSelectedTicketId(null);
      setResolvedComments("");
    } catch (error) {
      console.error("Resolve failed", error);
      toast.error("Failed to resolve ticket");
    } finally {
      setResolvingTicketId((current) =>
        current === ticketId ? null : current,
      );
    }
  };

  const handleCloseResolveDialog = () => {
    if (resolvingTicketId) {
      return;
    }

    setOpen(false);
    setSelectedTicketId(null);
    setResolvedComments("");
  };

  const openComment = (comment: string, title = "User Comment") => {
    setSelectedComment(comment);
    setSelectedCommentTitle(title);
    setCommentDialog(true);
  };

  const handleSendReportEmailToggle = useCallback(
    async (nextChecked: boolean) => {
      if (isUpdatingSendReportEmail || nextChecked === sendReportEmail) {
        return;
      }

      const previousValue = sendReportEmail;
      setSendReportEmail(nextChecked);
      setIsUpdatingSendReportEmail(true);

      try {
        await updateSendReportEmail(nextChecked);
        toast.success(
          `Send Email ${nextChecked ? "enabled" : "disabled"} successfully`,
        );
      } catch (error) {
        setSendReportEmail(previousValue);
        toast.error("Failed to update Send Email");
        console.error("Failed to put /admin/certificates:", error);
      } finally {
        setIsUpdatingSendReportEmail(false);
      }
    },
    [isUpdatingSendReportEmail, sendReportEmail],
  );

  const fetchTickets = useCallback(async () => {
    if (!selectedCourse) {
      setTickets([]);
      setSendReportEmail(false);
      setPagination({
        totalCount: 0,
        totalPages: 1,
        page: 1,
        limit,
        next: false,
        previous: false,
      });
      return;
    }

    try {
      setLoading(true);

      const response = await getReportedProblems({
        courseId: selectedCourse,
        page,
        limit,
        search,
      });
      const data: ReportedProblemItem[] = response.data;

      const formatted: TicketsType[] = data.map((item) => ({
        id: item._id,
        ticketNumber: item.identifier || "-",
        date: new Date(item.createdAt).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }),
        reportedBy: item.userId?.fullName || "-",
        email: item.userId?.email || "-",
        category: item.type,
        comments: item.comments,
        resolvedAt: item.resolvedAt
          ? new Date(item.resolvedAt).toLocaleString()
          : "-",
        resolvedComments: item.resolvedComments || "",
        status: item.status === "ACTIVE" ? "Pending" : "Resolved",
      }));

      setTickets(formatted);
      setSendReportEmail(response.sendReportEmail);
      setPagination(response.pagination);
    } catch (error: any) {
      console.error("Error fetching tickets", error);
      setSendReportEmail(false);
      setPagination({
        totalCount: 0,
        totalPages: 1,
        page,
        limit,
        next: false,
        previous: false,
      });
      toast.error(error.response.data.message || "Failed to fetch tickets");
    } finally {
      setLoading(false);
    }
  }, [limit, page, search, selectedCourse]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleCourseChange = (courseId: string) => {
    setPage(1);
    setSelectedCourse(courseId);
  };

  const handleSearchChange = (value: string) => {
    setPage(1);
    setSearch(value);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(
      Math.min(Math.max(1, nextPage), Math.max(1, pagination.totalPages)),
    );
  };

  const totalPages = Math.max(1, pagination.totalPages);
  const safeCurrentPage = Math.min(page, totalPages);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-between flex-col lg:flex-row gap-4 items-center">
        <h2 className="justify-start text-2xl font-bold w-full lg:w-auto">
          Tickets
        </h2>

        <div className="flex flex-wrap flex-1 w-full gap-2 lg:gap-4 lg:justify-end">
          <CourseSelect value={selectedCourse} onChange={handleCourseChange} />
          <TableSearch value={search} onChange={handleSearchChange} />
          <div className="flex items-center space-x-2">
            <SwitchOrignial
              checked={sendReportEmail}
              onCheckedChange={handleSendReportEmailToggle}
              disabled={isUpdatingSendReportEmail || loading || !selectedCourse}
            />
            <Label className="text-paragraph">Send Email</Label>
          </div>
        </div>
      </div>

      {/* Loading */}
      {loading && <p className="text-paragraph text-sm">Loading Tickets...</p>}

      {/* Empty */}
      {!loading && tickets.length === 0 && (
        <p className="text-paragraph text-sm">No Tickets found.</p>
      )}

      {/* Table */}
      {!loading && tickets.length > 0 && (
        <div className="flex flex-col gap-4">
          <DataTable
            columns={TicketsColumns(
              openComment,
              handleResolveClick,
              resolvingTicketId,
            )}
            data={tickets}
            pageSize={limit}
          />

          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between pt-1">
            <div className="text-paragraph text-xs font-medium">
              Showing {tickets.length} results of{" "}
              {pagination.totalCount.toLocaleString()}
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={loading || safeCurrentPage <= 1}
                onClick={() => handlePageChange(page - 1)}
                className="px-3 py-1 border-none text-paragraph text-sm font-medium"
              >
                Prev
              </Button>

              {getPageNumbers(safeCurrentPage, totalPages).map(
                (pageNumber, index) => {
                  if (pageNumber === "ellipsis") {
                    return (
                      <span
                        key={`ellipsis-${index}`}
                        className="px-2 text-gray-500"
                      >
                        ...
                      </span>
                    );
                  }

                  const pageIndex = pageNumber as number;
                  const isActive = safeCurrentPage === pageIndex;

                  return (
                    <Button
                      key={pageIndex}
                      variant={isActive ? "default" : "outline"}
                      size="sm"
                      disabled={loading}
                      onClick={() => handlePageChange(pageIndex)}
                      className={`px-3 py-1 min-w-[32px] rounded-md text-sm font-medium ${
                        isActive
                          ? "bg-[#4c8dea] text-white hover:bg-[#4c8dea]"
                          : "bg-white hover:bg-gray-100"
                      }`}
                    >
                      {pageIndex}
                    </Button>
                  );
                },
              )}

              <Button
                variant="outline"
                size="sm"
                disabled={loading || safeCurrentPage >= totalPages}
                onClick={() => handlePageChange(page + 1)}
                className="px-3 py-1 border-none text-paragraph text-sm font-medium"
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      <TicketsCommentDialog
        open={commentDialog}
        onOpenChange={setCommentDialog}
        comment={selectedComment}
        title={selectedCommentTitle}
      />

      <TicketsConfirmDialog
        open={open}
        title="Resolve?"
        description="Are you sure you want to Resolve this? This action cannot be undone."
        onCancel={handleCloseResolveDialog}
        onConfirm={handleDelete}
        isProcessing={Boolean(resolvingTicketId)}
        processingText="Resolving ticket..."
        commentValue={resolvedComments}
        onCommentChange={setResolvedComments}
        commentPlaceholder="Add admin comment"
      />
    </div>
  );
};

export default Tickets;
