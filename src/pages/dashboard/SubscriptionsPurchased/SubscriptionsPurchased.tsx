import CourseSelect from "@/components/reusableComponents/CourseSelect";
import SubscriptionsPurchasedTable from "@/components/SubscriptionsPurchased/SubscriptionsPurchasedTable";
import { Button } from "@/components/ui/button";
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import TableSearch from "@/components/reusableComponents/TableSearch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import DateInput from "@/components/reusableComponents/DateInput";
import API from "@/services/api";
import { SubscriptionsPurchasedType } from "@/components/SubscriptionsPurchased/subscriptionsPurchased.type";
import { toast } from "sonner";
import { Download } from "iconoir-react";

type SubscriptionsPagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

const DEFAULT_PAGE = 1;
const SUBSCRIPTIONS_PAGE_LIMIT = 10;
const SUBSCRIPTIONS_SEARCH_DEBOUNCE_MS = 700;
const DEFAULT_SUBSCRIPTIONS_PAGINATION: SubscriptionsPagination = {
  total: 0,
  page: DEFAULT_PAGE,
  limit: SUBSCRIPTIONS_PAGE_LIMIT,
  totalPages: 1,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const pickString = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
};

const pickNumber = (...values: unknown[]): number | null => {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string" && value.trim()) {
      const cleaned = value.replace(/[^0-9.-]+/g, "");
      const parsed = Number(cleaned);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
};

const formatDate = (value: unknown): string => {
  if (typeof value !== "string" || !value.trim()) {
    return "-";
  }

  const trimmed = value.trim();
  const parsed = new Date(trimmed);

  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }

  const day = String(parsed.getDate()).padStart(2, "0");
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const year = parsed.getFullYear();

  return `${day}-${month}-${year}`;
};

const formatAmount = (amountValue: unknown, currencyValue: unknown): string => {
  const amount = pickNumber(amountValue);
  if (amount === null || !Number.isFinite(amount)) {
    return "-";
  }

  const formattedAmount = Number.isInteger(amount)
    ? String(amount)
    : amount.toFixed(2);
  const currency = pickString(currencyValue)?.toUpperCase();

  if (!currency || currency === "USD") {
    return `$${formattedAmount}`;
  }

  return `${formattedAmount} ${currency}`;
};

const extractSubscriptions = (responseData: unknown): unknown[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  if (Array.isArray(responseData.data)) {
    return responseData.data;
  }

  if (!isRecord(responseData.data)) {
    return [];
  }

  if (Array.isArray(responseData.data.data)) {
    return responseData.data.data;
  }

  if (Array.isArray(responseData.data.subscriptions)) {
    return responseData.data.subscriptions;
  }

  return [];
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

const extractSubscriptionsPagination = (
  responseData: unknown
): SubscriptionsPagination => {
  if (!isRecord(responseData)) {
    return DEFAULT_SUBSCRIPTIONS_PAGINATION;
  }

  const container = isRecord(responseData.data) ? responseData.data : responseData;
  const rawPagination = isRecord(container.pagination) ? container.pagination : {};

  const page = Math.max(1, Math.floor(pickNumber(rawPagination.page) ?? DEFAULT_PAGE));
  const limit = Math.max(
    1,
    Math.floor(pickNumber(rawPagination.limit) ?? SUBSCRIPTIONS_PAGE_LIMIT)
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

const mapApiSubscription = (
  item: unknown,
): SubscriptionsPurchasedType => {
  if (!isRecord(item)) {
    return {
      purchaseId: undefined,
      userName: "-",
      purchaseType: "-",
      courseName: "-",
      planName: "-",
      purchasedItem: "-",
      type: "-",
      mode: "-",
      amount: "-",
      purchaseDate: "-",
      endDate: "-",
      status: "-",
    };
  }

  const plan = isRecord(item.planId)
    ? item.planId
    : isRecord(item.plan)
      ? item.plan
      : null;
  const course = isRecord(item.course) ? item.course : null;
  const user = isRecord(item.userId) ? item.userId : null;
  const productDetails = isRecord(item.productDetails) ? item.productDetails : null;
  const productCourse =
    productDetails && isRecord(productDetails.courseId)
      ? productDetails.courseId
      : null;

  const typeValue = pickString(item.type)?.toUpperCase() ?? "";
  const purchaseType = pickString(
    item.purchaseType,
    item.category,
    item.itemCategory,
    item.kind,
  ) ?? "-";
  const purchasedItem =
    pickString(
      item.purchasedItem,
      item.itemPurchased,
      course?.name,
      productCourse?.name,
      item.courseName,
      item.name,
      item.title,
    ) ?? "-";
  const mode =
    pickString(item.mode) ??
    (pickString(item.transactionId, item.paymentIntentId)?.toUpperCase() === "MANUAL"
      ? "MANUAL"
      : "STRIPE");
  const cancelled =
    item.cancelled === true ||
    item.isCancelled === true ||
    (pickString(item.status)?.toLowerCase().includes("cancel") ?? false);

  return {
    purchaseId:
      pickString(
        item.purchaseId,
        item._id,
        item.id,
        item.subscriptionId,
        item.refId,
        item.userAddAccessId,
        item.accessId,
      ) ?? undefined,
    userName:
      pickString(
        user?.fullName,
        item.userName,
        item.fullName,
        user?.name,
        user?.email,
        item.userEmail,
      ) ?? "-",
    purchaseType,
    courseName:
      typeValue === "SUBSCRIPTION" || typeValue === "FREE_TRIAL"
        ? purchasedItem
        : pickString(item.courseName, course?.name, productCourse?.name) ?? "-",
    planName: pickString(plan?.planName, item.planName) ?? "-",
    purchasedItem,
    type: typeValue || "-",
    mode,
    amount: formatAmount(
      item.purchaseAmount ?? item.amountPaid ?? item.amount ?? item.price ?? item.totalPrice,
      item.currency,
    ),
    purchaseDate: formatDate(
      item.purchaseDate ?? item.purchasedOn ?? item.createdAt ?? item.startDate,
    ),
    endDate: formatDate(item.endDate ?? item.expiresOn ?? item.expiryDate ?? item.expiresAt),
    status: pickString(item.status) ?? "-",
    cancelled,
  };
};

const SubscriptionsPurchased = () => {
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("INDIVIDUAL");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(DEFAULT_PAGE);
  const [pagination, setPagination] = useState<SubscriptionsPagination>(
    DEFAULT_SUBSCRIPTIONS_PAGINATION
  );
  const [subscriptions, setSubscriptions] = useState<SubscriptionsPurchasedType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [areFiltersLocked, setAreFiltersLocked] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const latestRequestIdRef = useRef(0);
  const searchVersionRef = useRef(0);

  const lockFilters = () => {
    setAreFiltersLocked(true);
  };

  const handleCourseChange = (courseId: string) => {
    if (areFiltersLocked) return;
    lockFilters();
    setCurrentPage(DEFAULT_PAGE);
    setSelectedCourse(courseId);
  };

  const handleFilterChange = (filter: string) => {
    if (areFiltersLocked) return;
    lockFilters();
    setCurrentPage(DEFAULT_PAGE);
    setSelectedFilter(filter);
  };

  const handleStartDateChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextStartDate = event.target.value;

    if (areFiltersLocked) return;
    lockFilters();
    setCurrentPage(DEFAULT_PAGE);
    setStartDate(nextStartDate);

    if (endDate && nextStartDate && endDate < nextStartDate) {
      setEndDate("");
      toast.error("End date cannot be less than start date.");
    }
  };

  const handleEndDateChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextEndDate = event.target.value;

    if (areFiltersLocked) return;

    if (startDate && nextEndDate && nextEndDate < startDate) {
      toast.error("End date cannot be less than start date.");
      return;
    }

    lockFilters();
    setCurrentPage(DEFAULT_PAGE);
    setEndDate(nextEndDate);
  };

  const handleSearchChange = (value: string) => {
    searchVersionRef.current += 1;
    setSearch(value);
  };

  const filtersDisabled = isLoading || areFiltersLocked;
  const searchDisabled = areFiltersLocked;

  const loadSubscriptions = useCallback(async () => {
    const courseId = selectedCourse.trim();
    if (!courseId) {
      latestRequestIdRef.current += 1;
      setSubscriptions([]);
      setPagination(DEFAULT_SUBSCRIPTIONS_PAGINATION);
      setAreFiltersLocked(false);
      return;
    }

    const requestId = latestRequestIdRef.current + 1;
    latestRequestIdRef.current = requestId;
    const searchVersion = searchVersionRef.current;
    const isCurrentRequest = () => requestId === latestRequestIdRef.current;
    const canApplyResponse = () =>
      isCurrentRequest() && searchVersion === searchVersionRef.current;

    try {
      setIsLoading(true);

      const params: Record<string, string> = {
        courseId,
        filter: selectedFilter,
        page: String(currentPage),
        limit: String(SUBSCRIPTIONS_PAGE_LIMIT),
      };
      const trimmedSearch = debouncedSearch.trim();
      if (trimmedSearch) {
        params.search = trimmedSearch;
      }
      if (startDate) {
        params.startDate = startDate;
      }
      if (endDate) {
        params.endDate = endDate;
      }

      const response = await API.get("/admin/subscriptions", { params });
      if (!canApplyResponse()) {
        return;
      }

      const items = extractSubscriptions(response.data as unknown);
      const nextPagination = extractSubscriptionsPagination(response.data as unknown);
      setPagination(nextPagination);

      if (currentPage > nextPagination.totalPages) {
        setCurrentPage(nextPagination.totalPages);
        return;
      }

      setSubscriptions(items.map((item) => mapApiSubscription(item)));
    } catch (error) {
      if (!canApplyResponse()) {
        return;
      }

      setSubscriptions([]);
      setPagination(DEFAULT_SUBSCRIPTIONS_PAGINATION);
      toast.error("Failed to load subscriptions.");
      console.error("Failed to fetch /admin/subscriptions:", error);
    } finally {
      if (isCurrentRequest()) {
        setIsLoading(false);
        setAreFiltersLocked(false);
      }
    }
  }, [selectedCourse, selectedFilter, debouncedSearch, startDate, endDate, currentPage]);

  useEffect(() => {
    const nextSearch = search.trim();

    const timeout = window.setTimeout(() => {
      setDebouncedSearch((previousSearch) =>
        previousSearch === nextSearch ? previousSearch : nextSearch
      );
      setCurrentPage(DEFAULT_PAGE);
    }, SUBSCRIPTIONS_SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  const handleExportCsv = useCallback(async () => {
    const courseId = selectedCourse.trim();
    if (!courseId) {
      toast.error("Please select a course first.");
      return;
    }

    try {
      setIsExportingCsv(true);

      const params: Record<string, string> = {
        courseId,
        filter: selectedFilter,
      };
      const trimmedSearch = search.trim();
      if (trimmedSearch) {
        params.search = trimmedSearch;
      }
      if (startDate) {
        params.startDate = startDate;
      }
      if (endDate) {
        params.endDate = endDate;
      }

      const response = await API.get("/admin/export-csv-subscriptions", {
        params,
        responseType: "blob",
      });

      const disposition =
        (response.headers?.["content-disposition"] as string | undefined) ||
        (response.headers?.["Content-Disposition"] as string | undefined) ||
        "";

      const filename = extractFilename(disposition, "subscriptions.csv");
      const url = window.URL.createObjectURL(response.data as Blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success("Subscriptions CSV exported successfully.");
    } catch (error) {
      toast.error("Failed to export subscriptions CSV.");
      console.error("Failed to export /admin/export-csv-subscriptions:", error);
    } finally {
      setIsExportingCsv(false);
    }
  }, [selectedCourse, selectedFilter, search, startDate, endDate]);

  return (
    <div className="flex flex-col gap-4">
      {/* HEADER */}
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-black text-lg md:text-2xl font-bold nd:leading-[46px]">
          Subscriptions Purchased
        </h2>
        <CourseSelect
          value={selectedCourse}
          onChange={handleCourseChange}
          disabled={filtersDisabled}
        />
      </div>
      <div className="flex justify-between items-center flex-wrap gap-3">
        <div className="flex gap-1 md:gap-3 items-center max-w-2xl w-full flex-wrap">
          <Select
            value={selectedFilter}
            onValueChange={handleFilterChange}
            disabled={filtersDisabled}
          >
            <SelectTrigger className="w-full h-[44px]">
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INDIVIDUAL">Individual</SelectItem>
              <SelectItem value="SUBSCRIPTION">Subscription</SelectItem>
              <SelectItem value="FREE_TRIAL">Free Trial</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex flex-col gap-1 w-full">
            <label className="text-xs font-medium text-paragraph" htmlFor="startDate">
              Start Date
            </label>
            <DateInput
              id="startDate"
              value={startDate}
              onChange={handleStartDateChange}
              disabled={filtersDisabled}
              className="w-full h-[44px]"
              placeholder="Start Date"
              max={endDate || undefined}
            />
          </div>
          <div className="flex flex-col gap-1 w-full">
            <label className="text-xs font-medium text-paragraph" htmlFor="endDate">
              End Date
            </label>
            <DateInput
              id="endDate"
              value={endDate}
              onChange={handleEndDateChange}
              disabled={filtersDisabled}
              className="w-full h-[44px]"
              placeholder="End Date"
              min={startDate || undefined}
            />
          </div>
        </div>
        <div className="flex gap-1 md:gap-3 items-center">
          <TableSearch
            value={search}
            onChange={handleSearchChange}
            disabled={searchDisabled}
          />
          <Button
            variant="secondary"
            className="h-[44px] flex items-center gap-1 md:gap-2"
            onClick={handleExportCsv}
            disabled={isExportingCsv}
          >
            <Download className="w-4 h-4" />
            {isExportingCsv ? "Exporting..." : "Export CSV"}
          </Button>
        </div>
      </div>
      <SubscriptionsPurchasedTable
        data={subscriptions}
        isLoading={isLoading}
        onSubscriptionsChanged={loadSubscriptions}
      />

      {pagination.totalPages > 1 && (
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between pt-1">
          <div className="text-paragraph text-xs font-medium">
            Showing {subscriptions.length} results of {pagination.total.toLocaleString()}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={isLoading || currentPage <= 1}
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
                  disabled={isLoading}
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
              disabled={isLoading || currentPage >= pagination.totalPages}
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

export default SubscriptionsPurchased;
