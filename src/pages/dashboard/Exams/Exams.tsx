"use client";

import { useState, useEffect, useCallback } from "react";
import { ReusableFilterTabs } from "@/components/reusableComponents/ReusableFilterTabs";
import { FileItem } from "@/components/exams/examsPage.data";
import { Button } from "@/components/ui/button";
import { ExamsPageColumns } from "@/components/exams/examsPage.columns";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import ExamsPageTable from "@/components/exams/ExamsPageTable";
import TableSearch from "@/components/reusableComponents/TableSearch";
import MockExamDialog from "@/components/exams/MockExamDialog";
import PracticeExamDialog from "@/components/exams/PracticeExamDialog";
import API from "@/services/api";
import { toast } from "sonner";
import { SortingState } from "@tanstack/react-table";

interface MockExamResponse {
  success?: boolean;
  message?: string;
  data?: {
    data?: Array<{
      _id: string;
      order?: number;
      courseId?: string;
      name?: string;
      status?: "ACTIVE" | "INACTIVE" | "DELETED" | string;
      numberOfQuestions?: number;
      questionCount?: number;
      timeInMin?: string;
      price?: number;
      isRandom?: boolean;
      passingPercentage?: number;
      instructions?: string;
      syllabus?: Array<{
        domain?: string;
        percentage?: number;
      }>;
      remarks?: Array<{
        start?: number;
        end?: number;
        remarks?: string;
      }>;
    }>;
    pagination?: {
      totalCount?: number;
      totalPages?: number;
      page?: number;
      limit?: number;
      next?: boolean;
      previous?: boolean;
      total?: number;
    };
  };
}

interface MockExamDomainsResponse {
  success?: boolean;
  message?: string;
  data?: unknown;
}

type ExamsPagination = {
  totalCount: number;
  totalPages: number;
  page: number;
  limit: number;
  next: boolean;
  previous: boolean;
};

const LIMIT = 10;
const DEFAULT_EXAMS_PAGINATION: ExamsPagination = {
  totalCount: 0,
  totalPages: 1,
  page: 1,
  limit: LIMIT,
  next: false,
  previous: false,
};

const DEFAULT_EXAMS_SORTING: SortingState = [
  { id: "name", desc: false },
  { id: "price", desc: true },
];

const mapExamsSortingParams = (sorting: SortingState) => {
  return sorting.reduce<Record<string, "asc" | "desc">>((params, sort) => {
    const direction = sort.desc ? "desc" : "asc";

    if (sort.id === "name") {
      params.nameSort = direction;
    }

    if (sort.id === "price") {
      params.priceSort = direction;
    }

    return params;
  }, {});
};

const toSafeNumber = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const getApiErrorMessage = (error: unknown, fallback: string) => {
  const response = (
    error as { response?: { data?: { message?: unknown } } }
  )?.response;

  const backendMessage = response?.data?.message;
  if (typeof backendMessage === "string" && backendMessage.trim().length > 0) {
    return backendMessage;
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
};

const extractDomainNames = (payload: unknown): string[] => {
  if (!payload || typeof payload !== "object") {
    return [];
  }

  const root = payload as {
    data?: unknown;
  };

  const possibleArrays = [payload, root.data].flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }

    const maybeObject = item as { data?: unknown };

    if (Array.isArray(item)) {
      return [item];
    }

    if (Array.isArray(maybeObject.data)) {
      return [maybeObject.data];
    }

    return [];
  });

  const firstArray = possibleArrays[0] ?? [];

  const names = firstArray
    .map((item) => {
      if (typeof item === "string") {
        return item;
      }

      if (!item || typeof item !== "object") {
        return "";
      }

      const domainObj = item as {
        domainName?: string;
        name?: string;
        title?: string;
        domain?: string;
      };

      return (
        domainObj.domainName ??
        domainObj.name ??
        domainObj.title ??
        domainObj.domain ??
        ""
      );
    })
    .filter((name): name is string => Boolean(name));

  return Array.from(new Set(names));
};

const Exams = () => {
  const [activeTab, setActiveTab] = useState<
    "mockQuestions" | "practiceQuestions"
  >("mockQuestions");
  const [selectedCourse, setSelectedCourse] = useState("");

  const [mockOpen, setMockOpen] = useState(false);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<FileItem | null>(null);
  const [tableData, setTableData] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<ExamsPagination>(
    DEFAULT_EXAMS_PAGINATION
  );
  const [sorting, setSorting] = useState<SortingState>(DEFAULT_EXAMS_SORTING);
  const [statusUpdatingIds, setStatusUpdatingIds] = useState<string[]>([]);
  const [mockExamDomains, setMockExamDomains] = useState<string[]>([]);
  const [isMockExamDomainsLoading, setIsMockExamDomainsLoading] =
    useState(false);

  const fetchMockExamData = useCallback(async (
    type: "MOCK" | "PRACTICE",
    pageToFetch = currentPage
  ) => {
    if (!selectedCourse) {
      setTableData([]);
      setPagination(DEFAULT_EXAMS_PAGINATION);
      return;
    }

    try {
      setLoading(true);
      const res = await API.get<MockExamResponse>("/admin/mock-exam", {
        params: {
          page: pageToFetch,
          limit: LIMIT,
          search: debouncedSearch.trim(),
          type,
          courseId: selectedCourse,
          ...mapExamsSortingParams(sorting),
        },
      });

      const rows = (res.data?.data?.data ?? []).map((item, index) => ({
        id: item._id,
        courseId: item.courseId,
        order: item.order ?? (pageToFetch - 1) * LIMIT + index + 1,
        name: item.name ?? "-",
        totalQuestions:
          type === "PRACTICE"
            ? item.questionCount ?? item.numberOfQuestions ?? 0
            : item.numberOfQuestions ?? item.questionCount ?? 0,
        plan: "",
        duration: type === "PRACTICE" ? "-" : item.timeInMin ?? "-",
        numberOfQuestions:
          item.numberOfQuestions ??
          (type === "PRACTICE" ? item.questionCount : undefined),
        timeInMin: item.timeInMin ?? "",
        price: item.price ?? 0,
        isRandom: item.isRandom,
        passingPercentage: item.passingPercentage,
        instructions: item.instructions ?? "",
        syllabus: (item.syllabus ?? [])
          .filter((entry) => entry.domain)
          .map((entry) => ({
            domain: entry.domain ?? "",
            percentage: entry.percentage ?? 0,
          })),
        remarks: (item.remarks ?? []).map((entry) => ({
          start: entry.start ?? 0,
          end: entry.end ?? 0,
          remarks: entry.remarks ?? "",
        })),
        status: item.status ?? "ACTIVE",
      }));
      setTableData(rows);

      const apiPagination = res.data?.data?.pagination;
      const totalCount = Math.max(
        0,
        Math.floor(
          toSafeNumber(apiPagination?.totalCount ?? apiPagination?.total, rows.length)
        )
      );
      const totalPages = Math.max(
        1,
        Math.floor(
          toSafeNumber(
            apiPagination?.totalPages,
            Math.max(1, Math.ceil(totalCount / LIMIT))
          )
        )
      );
      const resolvedPage = Math.max(
        1,
        Math.floor(toSafeNumber(apiPagination?.page, pageToFetch))
      );
      const resolvedLimit = Math.max(
        1,
        Math.floor(toSafeNumber(apiPagination?.limit, LIMIT))
      );

      setPagination({
        totalCount,
        totalPages,
        page: resolvedPage,
        limit: resolvedLimit,
        next: Boolean(apiPagination?.next),
        previous: Boolean(apiPagination?.previous),
      });

      if (resolvedPage > totalPages) {
        setCurrentPage(totalPages);
      }

      console.log(`GET /admin/mock-exam (${type}) response:`, res.data);
    } catch (error) {
      setTableData([]);
      setPagination(DEFAULT_EXAMS_PAGINATION);
      console.error(`Failed to fetch /admin/mock-exam (${type}):`, error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, selectedCourse, sorting]);

  const handleSortingChange: React.Dispatch<
    React.SetStateAction<SortingState>
  > = useCallback((updater) => {
    setSorting((previousSorting) => {
      const nextSorting =
        typeof updater === "function" ? updater(previousSorting) : updater;
      const sortById = new Map(
        [...previousSorting, ...nextSorting].map((sort) => [sort.id, sort])
      );

      return DEFAULT_EXAMS_SORTING.map(
        (defaultSort) => sortById.get(defaultSort.id) ?? defaultSort
      );
    });
    setCurrentPage(1);
  }, []);

  const fetchMockExamDomains = async (courseId: string) => {
    if (!courseId) {
      setMockExamDomains([]);
      return;
    }

    try {
      setIsMockExamDomainsLoading(true);

      const res = await API.get<MockExamDomainsResponse>(
        `/admin/mock-exam-domains/${courseId}`
      );

      const domains = extractDomainNames(res.data);
      setMockExamDomains(domains);

      console.log("GET /admin/mock-exam-domains response:", res.data);
    } catch (error) {
      setMockExamDomains([]);
      console.error("Failed to fetch /admin/mock-exam-domains:", error);
    } finally {
      setIsMockExamDomainsLoading(false);
    }
  };

  const nextOrder = Math.max(1, (pagination?.totalCount ?? tableData.length) + 1);

  const handleCourseChange = (courseId: string) => {
    setSelectedCourse(courseId);
    setCurrentPage(1);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 350);

    return () => {
      window.clearTimeout(timer);
    };
  }, [search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, sorting]);

  useEffect(() => {
    fetchMockExamData(
      activeTab === "mockQuestions" ? "MOCK" : "PRACTICE",
      currentPage
    );
  }, [activeTab, currentPage, fetchMockExamData]);

  const handleCreate = async () => {
    setSelectedItem(null);

    if (activeTab === "mockQuestions") {
      await fetchMockExamDomains(selectedCourse);
      setMockOpen(true);
    } else {
      setPracticeOpen(true);
    }
  };

  const handleEdit = async (row: FileItem) => {
    setSelectedItem(row);

    if (activeTab === "mockQuestions") {
      await fetchMockExamDomains(selectedCourse);
      setMockOpen(true);
    } else {
      setPracticeOpen(true);
    }
  };

  const handleDelete = async (row: FileItem) => {
    try {
      if (activeTab === "mockQuestions") {
        await API.delete(`/admin/mock-exam?id=${row.id}`);
        toast.success("Mock exam deleted successfully.");
        await fetchMockExamData("MOCK");
      } else {
        await API.delete(`/admin/practice-exam/${row.id}`);
        toast.success("Practice exam deleted successfully.");
        await fetchMockExamData("PRACTICE");
      }
    } catch (deleteError) {
      console.error("Failed to delete exam by id", deleteError);
      toast.error(getApiErrorMessage(deleteError, "Failed to delete exam."));
      throw deleteError;
    }
  };

  const handleToggleStatus = async (row: FileItem, nextChecked: boolean) => {
    if (statusUpdatingIds.includes(row.id)) {
      return;
    }

    const nextStatus = nextChecked ? "ACTIVE" : "INACTIVE";
    const currentStatus = String(row.status ?? "").trim().toUpperCase();

    if (currentStatus === nextStatus) {
      return;
    }

    try {
      setStatusUpdatingIds((prev) => [...prev, row.id]);

      if (activeTab === "mockQuestions") {
        const courseId = row.courseId?.trim();
        if (!courseId) {
          toast.error("Course id is missing for this mock exam.");
          return;
        }

        await API.put(
          "/admin/mock-exam",
          {
            mockExamId: row.id,
            status: nextStatus,
          },
          {
            params: {
              id: courseId,
            },
          }
        );
      } else {
        const courseId = row.courseId?.trim();
        if (!courseId) {
          toast.error("Course id is missing for this practice exam.");
          return;
        }

        await API.put(
          `/admin/practice-exam/${row.id}`,
          {
            practiceExamId: row.id,
            status: nextStatus,
          },
          {
            params: {
              courseId,
            },
          }
        );
      }

      setTableData((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, status: nextStatus } : item
        )
      );
      toast.success(`Exam turned ${nextStatus === "ACTIVE" ? "on" : "off"}.`);
    } catch (error) {
      console.error("Failed to update exam status:", error);
      toast.error("Failed to update exam status.");
    } finally {
      setStatusUpdatingIds((prev) => prev.filter((id) => id !== row.id));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">Exams</h2>
        <CourseSelect value={selectedCourse} onChange={handleCourseChange} />
      </div>

      <div className="flex justify-between items-center flex-wrap gap-3">
        <ReusableFilterTabs
          value={activeTab}
          defaultValue="mockQuestions"
          onValueChange={(value) =>
            setActiveTab(value as "mockQuestions" | "practiceQuestions")
          }
          tabs={[
            { value: "mockQuestions", label: "Mock Exams" },
            { value: "practiceQuestions", label: "Practice Exams" },
          ]}
        />

        <div className="flex gap-1 md:gap-3 items-center">
          <TableSearch value={search} onChange={setSearch} />

          <Button
            variant="secondary"
            className="h-[44px]"
            onClick={handleCreate}
          >
            {activeTab === "mockQuestions"
              ? "Create New Mock Exam"
              : "Create New Practice Exam"}
          </Button>
        </div>
      </div>

      <ExamsPageTable
        data={tableData}
        isLoading={loading}
        sorting={sorting}
        onSortingChange={handleSortingChange}
        columns={ExamsPageColumns(activeTab, {
          onEdit: handleEdit,
          onDelete: handleDelete,
          onToggleStatus: handleToggleStatus,
          isStatusUpdating: (id) => statusUpdatingIds.includes(id),
        })}
      />

      {pagination.totalPages > 1 && (
        <div className="flex justify-center gap-3 mt-3 items-center">
          <Button
            size="sm"
            disabled={loading || currentPage <= 1}
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
          >
            Previous
          </Button>

          <span className="text-sm">
            Page {pagination.page} of {pagination.totalPages}
          </span>

          <Button
            size="sm"
            disabled={loading || currentPage >= pagination.totalPages}
            onClick={() =>
              setCurrentPage((prev) => Math.min(pagination.totalPages, prev + 1))
            }
          >
            Next
          </Button>
        </div>
      )}

      {/* Mock Dialog */}
      <MockExamDialog
        open={mockOpen}
        onOpenChange={setMockOpen}
        data={selectedItem}
        nextOrder={nextOrder}
        domainOptions={mockExamDomains}
        domainOptionsLoading={isMockExamDomainsLoading}
        courseId={selectedCourse}
        onSaved={() => fetchMockExamData("MOCK")}
      />

      {/* Practice Dialog */}
      <PracticeExamDialog
        open={practiceOpen}
        onOpenChange={setPracticeOpen}
        data={selectedItem}
        nextOrder={nextOrder}
        courseId={selectedCourse}
        onSaved={() => fetchMockExamData("PRACTICE")}
      />
    </div>
  );
};

export default Exams;
