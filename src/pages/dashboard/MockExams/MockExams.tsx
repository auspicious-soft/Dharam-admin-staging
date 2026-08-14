import MockExamsTable from "@/components/mockExams/MockExamsTable";
import { MockExamsItem } from "@/components/mockExams/mockExams.data";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import TableSearch from "@/components/reusableComponents/TableSearch";
import { Button } from "@/components/ui/button";
import API from "@/services/api";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { SortingState } from "@tanstack/react-table";

interface MockExamResultsApiItem {
  _id?: string;
  attemptNumber?: number;
  currentStatus?: string;
  user?: {
    fullName?: string;
  }
  correct?: number;
  incorrect?: number;
  unanswered?: number;
  overallPercentage?: number;
  remarks?: string | null;
  exam?: {
    name?: string;
    remarks?: Array<{
      start?: number;
      end?: number;
      remarks?: string;
    }>;
  };
  domainSummary?: Array<{
    domain?: string;
    successRate?: number;
    correct?: number;
    total?: number;
  }>;
  createdAt?: string;
  timeTaken?: string | null;
}

interface MockExamResultsResponse {
  success?: boolean;
  message?: string;
  data?: {
    data?: MockExamResultsApiItem[];
    pagination?: {
      page?: number;
      limit?: number;
      totalPages?: number;
      total?: number;
      totalCount?: number;
      next?: boolean;
      previous?: boolean;
    };
  };
}

const formatDate = (value?: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
};

const normalizeStatus = (item: MockExamResultsApiItem): "Completed" | "Unfinished" => {
  const status = String(item.currentStatus ?? "")
    .trim()
    .toUpperCase();

  if (
    status === "COMPLETED" ||
    status === "FINISHED" ||
    status === "PASSED" ||
    status === "SUBMITTED"
  ) {
    return "Completed";
  }

  return "Unfinished";
};

const getScore = (item: MockExamResultsApiItem) => {
  if (typeof item.overallPercentage === "number") {
    const totalQuestions =
      (item.correct ?? 0) + (item.incorrect ?? 0) + (item.unanswered ?? 0);

    if (totalQuestions > 0) {
      return `${item.overallPercentage}% (${item.correct ?? 0}/${totalQuestions})`;
    }

    return `${item.overallPercentage}%`;
  }

  return "-";
};

const toSafeCount = (value?: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;

const toSafeOptionalCount = (value?: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : undefined;

const toSafePercentage = (value?: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;

const extractFilename = (disposition: string, fallback: string) => {
  const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  return match?.[1] || fallback;
};

const LIMIT = 12;

const mapMockExamResultsSortingParams = (sorting: SortingState) => {
  return sorting.reduce<Record<string, "asc" | "desc">>((params, sort) => {
    const direction = sort.desc ? "desc" : "asc";

    if (sort.id === "examName") {
      params.examnameSort = direction;
    }

    if (sort.id === "userName") {
      params.userSort = direction;
    }

    if (sort.id === "date") {
      params.dateSort = direction;
    }

    if (sort.id === "status") {
      params.statusSort = direction;
    }

    if (sort.id === "score") {
      params.scoreSort = direction;
    }

    if (sort.id === "timeTaken") {
      params.timeSort = direction;
    }

    if (sort.id === "attemptNumber") {
      params.attemptSort = direction;
    }

    return params;
  }, {});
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

const MockExams = () => {
  const [selectedCourse, setSelectedCourse] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [data, setData] = useState<MockExamsItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    totalPages: number;
    total: number;
  } | null>(null);

  const handleCourseChange = (courseId: string) => {
    setSelectedCourse(courseId);
    setCurrentPage(1);
  };

  const fetchMockExamResults = useCallback(async () => {
    if (!selectedCourse) {
      setData([]);
      setPagination(null);
      return;
    }

    try {
      setLoading(true);

      const response = await API.get<MockExamResultsResponse>(
        "/admin/mock-exam-results",
        {
          params: {
            page: currentPage,
            limit: LIMIT,
            search: debouncedSearch.trim(),
            courseId: selectedCourse,
            ...mapMockExamResultsSortingParams(sorting),
          },
        }
      );

      const rows: MockExamsItem[] = (response.data?.data?.data ?? []).map(
        (item, index) => ({
          id: item._id ?? String(index + 1),
          examName: item.exam?.name ?? "-",
          date: formatDate(item.createdAt),
          userName: item?.user?.fullName ,
          timeTaken: item.timeTaken ?? "-",
          attemptNumber: item.attemptNumber ?? 0,
          score: getScore(item),
          status: normalizeStatus(item),
          report: {
            score: item.overallPercentage ?? 0,
            timeSpent: item.timeTaken ?? "-",
            correct: toSafeCount(item.correct),
            incorrect: toSafeCount(item.incorrect),
            unanswered: toSafeCount(item.unanswered),
            domains: (item.domainSummary ?? []).map((entry) => ({
              name: entry.domain ?? "-",
              percentage: toSafePercentage(entry.successRate),
              correct: toSafeOptionalCount(entry.correct),
              total: toSafeOptionalCount(entry.total),
            })),
            remarks: (item.exam?.remarks ?? []).map((remark) => ({
              start: toSafePercentage(remark.start),
              end: toSafePercentage(remark.end),
              remarks: remark.remarks ?? "",
            })),
          },
        })
      );

      setData(rows);

      const apiPagination = response.data?.data?.pagination;
      const totalPages = Number(apiPagination?.totalPages ?? 1);
      const resolvedTotalPages = totalPages > 0 ? totalPages : 1;

      setPagination({
        page: Number(apiPagination?.page ?? currentPage),
        limit: Number(apiPagination?.limit ?? LIMIT),
        totalPages: resolvedTotalPages,
        total: Number(apiPagination?.total ?? apiPagination?.totalCount ?? 0),
      });

      if (currentPage > resolvedTotalPages) {
        setCurrentPage(resolvedTotalPages);
      }
    } catch (error) {
      console.error("Failed to fetch /admin/mock-exam-results:", error);
      setData([]);
      setPagination(null);
      toast.error("Failed to load mock exam results.");
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, selectedCourse, sorting]);

  const handleSortingChange: React.Dispatch<
    React.SetStateAction<SortingState>
  > = useCallback((updater) => {
    setSorting(updater);
    setCurrentPage(1);
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    fetchMockExamResults();
  }, [fetchMockExamResults]);

  const handleExportCsv = useCallback(async () => {
    if (!selectedCourse) {
      toast.error("Please select a course first.");
      return;
    }

    try {
      setExportingCsv(true);

      const response = await API.get("/admin/download-mock-exam-result", {
        params: {
          courseId: selectedCourse,
          search: search.trim(),
        },
        responseType: "blob",
      });

      const disposition =
        (response.headers?.["content-disposition"] as string | undefined) ||
        (response.headers?.["Content-Disposition"] as string | undefined) ||
        "";

      const filename = extractFilename(disposition, "mock-exam-results.csv");
      const url = window.URL.createObjectURL(response.data as Blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success("CSV exported successfully.");
    } catch (error) {
      console.error("Failed to export /admin/download-mock-exam-result:", error);
      toast.error("Failed to export CSV.");
    } finally {
      setExportingCsv(false);
    }
  }, [search, selectedCourse]);

  const filteredData = useMemo(() => data, [data]);

  return (
    <div className="flex flex-col gap-4">
      {/* HEADER */}
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-black text-lg md:text-2xl font-bold nd:leading-[46px]">
          Mock Exams
        </h2>
        <CourseSelect value={selectedCourse} onChange={handleCourseChange} />
      </div>
      <div className="flex md:justify-end items-center flex-wrap gap-3">
        <TableSearch value={search} onChange={setSearch} />
        <Button
          variant="secondary"
          className="h-[44px] flex items-center gap-1 md:gap-2"
          onClick={handleExportCsv}
          disabled={exportingCsv || !selectedCourse}
        >
          {exportingCsv ? "Exporting..." : "Export CSV"}
        </Button>
      </div>
      <MockExamsTable
        data={filteredData}
        isLoading={loading}
        sorting={sorting}
        onSortingChange={handleSortingChange}
      />

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between pt-1">
          <div className="text-paragraph text-xs font-medium">
            Showing {filteredData.length} results of{" "}
            {pagination.total.toLocaleString()}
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

            {getPageNumbers(pagination.page, pagination.totalPages).map(
              (page, index) => {
                if (page === "ellipsis") {
                  return (
                    <span
                      key={`ellipsis-${index}`}
                      className="px-2 text-gray-500"
                    >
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
              }
            )}

            <Button
              variant="outline"
              size="sm"
              disabled={loading || currentPage >= pagination.totalPages}
              onClick={() =>
                setCurrentPage((prev) =>
                  Math.min(pagination.totalPages, prev + 1)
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

export default MockExams;
