import { Button } from "@/components/ui/button";
import React, { useMemo, useState } from "react";
import UserImage from "/user-image.png";
import ViewReportDialog, { ReportData } from "../ViewReportDialog";
import API from "@/services/api";
import { toast } from "sonner";

export type ActivityLogItem = {
  id: string;
  type: string;
  message: string;
  createdAt: string;
  updatedAt: string;
  userImage?: string | null;
  userName?: string;
  currentStatus?: string;
  score?: number;
  correct?: number;
  incorrect?: number;
  unanswered?: number;
  courseName?: string;
};

export type ActivityPagination = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

type Props = {
  data: ActivityLogItem[];
  pagination: ActivityPagination;
  isLoading?: boolean;
  onPageChange: (page: number) => void;
};

const formatDateTime = (value: string) => {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${day}-${month}-${year} ${hours}:${minutes}`;
};

const isMockExamType = (type: string) => {
  const normalized = type.trim().toUpperCase();
  return (
    normalized === "MOCK_EXAM" ||
    normalized === "MOCKEXAM" ||
    normalized.includes("MOCK")
  );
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
      const parsed = Number(value);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
};

const formatDuration = (value: unknown): string => {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  const seconds = pickNumber(value);
  if (seconds === null || seconds < 0) {
    return "-";
  }

  const wholeSeconds = Math.floor(seconds);
  const hours = Math.floor(wholeSeconds / 3600);
  const minutes = Math.floor((wholeSeconds % 3600) / 60);
  const secs = wholeSeconds % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0"
  )}:${String(secs).padStart(2, "0")}`;
};

const extractExamResultPayload = (responseData: unknown): Record<string, unknown> | null => {
  if (!isRecord(responseData)) {
    return null;
  }

  if (isRecord(responseData.data)) {
    const dataRecord = responseData.data;
    if (isRecord(dataRecord.data)) {
      return dataRecord.data;
    }

    return dataRecord;
  }

  return null;
};

const mapExamResultToReport = (
  responseData: unknown,
  fallbackActivity: ActivityLogItem
): ReportData => {
  const payload = extractExamResultPayload(responseData);
  const score = Math.max(
    0,
    Math.round(
      pickNumber(
        payload?.score,
        payload?.overallPercentage,
        payload?.percentage,
        fallbackActivity.score
      ) ?? 0
    )
  );
  const correct = Math.max(
    0,
    Math.floor(pickNumber(payload?.correct, payload?.correctAnswers, fallbackActivity.correct) ?? 0)
  );
  const incorrect = Math.max(
    0,
    Math.floor(
      pickNumber(payload?.incorrect, payload?.incorrectAnswers, payload?.wrong, fallbackActivity.incorrect) ?? 0
    )
  );
  const unanswered = Math.max(
    0,
    Math.floor(
      pickNumber(
        payload?.unanswered,
        payload?.unAnswered,
        payload?.skipped,
        fallbackActivity.unanswered
      ) ?? 0
    )
  );

  const rawDomainList =
    (Array.isArray(payload?.domainSummary) && payload?.domainSummary) ||
    (Array.isArray(payload?.domains) && payload?.domains) ||
    [];

  const scoreBreakDown = isRecord(payload?.scoreBreakDown)
    ? payload.scoreBreakDown
    : null;

  const scoreBreakdownDomains = scoreBreakDown
    ? Object.entries(scoreBreakDown)
        .filter(([, value]) => isRecord(value))
        .map(([domainName, value]) => {
          const percentage = pickNumber(value.percentage);
          const correctCount = pickNumber(value.correct);
          const totalCount = pickNumber(value.total);
          const computedPercentage =
            percentage !== null
              ? percentage
              : correctCount !== null && totalCount !== null && totalCount > 0
                ? (correctCount / totalCount) * 100
                : 0;

          return {
            name: domainName,
            percentage: computedPercentage,
            correct:
              correctCount !== null
                ? Math.max(0, Math.floor(correctCount))
                : undefined,
            total:
              totalCount !== null
                ? Math.max(0, Math.floor(totalCount))
                : undefined,
          };
        })
    : [];

  const arrayBasedDomains = rawDomainList
    .filter(isRecord)
    .map((domainItem) => {
      const domainCorrect = pickNumber(domainItem.correct);
      const domainTotal = pickNumber(domainItem.total);

      return {
        name: pickString(domainItem.name, domainItem.domainName, domainItem.domain) ?? "Unknown Domain",
        percentage: pickNumber(domainItem.percentage, domainItem.successRate, domainItem.score) ?? 0,
        correct:
          domainCorrect !== null
            ? Math.max(0, Math.floor(domainCorrect))
            : undefined,
        total:
          domainTotal !== null
            ? Math.max(0, Math.floor(domainTotal))
            : undefined,
      };
    });

  const domains =
    scoreBreakdownDomains.length > 0 ? scoreBreakdownDomains : arrayBasedDomains;

  return {
    score,
    timeSpent: formatDuration(
      payload?.timeTaken ??
        payload?.timeSpent ??
        payload?.duration ??
        payload?.durationInSeconds
    ),
    correct,
    incorrect,
    unanswered,
    domains,
  };
};

const isCompletedStatus = (status?: string) => {
  const normalized = status?.trim().toUpperCase();
  if (!normalized) {
    return true;
  }

  return (
    normalized === "COMPLETED" ||
    normalized === "COMPLETE" ||
    normalized === "FINISHED" ||
    normalized === "SUBMITTED" ||
    normalized === "PASS"
  );
};

const canShowViewReport = (activity: ActivityLogItem) =>
  isMockExamType(activity.type) && isCompletedStatus(activity.currentStatus);

const ActivityLog = ({ data, pagination, isLoading = false, onPageChange }: Props) => {
  const [open, setOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<ActivityLogItem | null>(null);
  const [report, setReport] = useState<ReportData | undefined>(undefined);
  const [loadingReportId, setLoadingReportId] = useState<string | null>(null);

  const selectedReport: ReportData | undefined = useMemo(() => {
    if (report) {
      return report;
    }

    if (!selectedLog || !canShowViewReport(selectedLog)) {
      return undefined;
    }

    const correct = Math.max(0, Number(selectedLog.correct ?? 0));
    const incorrect = Math.max(0, Number(selectedLog.incorrect ?? 0));
    const unanswered = Math.max(0, Number(selectedLog.unanswered ?? 0));

    return {
      score: Math.max(0, Math.round(Number(selectedLog.score ?? 0))),
      timeSpent: "-",
      correct,
      incorrect,
      unanswered,
      domains: [],
    };
  }, [report, selectedLog]);

  const handleReportOpen = async (activity: ActivityLogItem) => {
    if (!activity.id) {
      toast.error("Unable to load report for this activity.");
      return;
    }

    try {
      setLoadingReportId(activity.id);

      const response = await API.get("/admin/users-exam-result", {
        params: {
          id: activity.id,
        },
      });

      setSelectedLog(activity);
      setReport(mapExamResultToReport(response.data as unknown, activity));
      setOpen(true);
    } catch (error) {
      toast.error("Failed to load exam report.");
      console.error("Failed to fetch /admin/users-exam-result:", error);
    } finally {
      setLoadingReportId(null);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setSelectedLog(null);
      setReport(undefined);
    }
  };

  const currentPage = Math.max(1, Number(pagination.page || 1));
  const totalPages = Math.max(1, Number(pagination.totalPages || 1));
  const canGoPrevious = currentPage > 1;
  const canGoNext = currentPage < totalPages;

  return (
    <>
      <div className="p-4 bg-light-blue rounded-[10px] flex flex-col gap-5 lg:p-7">
        <h2 className="text-Black text-lg font-bold capitalize">
          Activity Log
        </h2>
        {isLoading && (
          <p className="text-sm text-muted-foreground">Loading activity log...</p>
        )}

        <div className="flex flex-col gap-[10px]">
          {!isLoading &&
            data.map((activity) => (
            <div
              key={activity.id}
              className="self-stretch  p-3 lg:p-5 bg-white rounded-2xl flex justify-between items-center gap-3 flex-col md:flex-row"
            >
              <div className="flex items-center gap-2.5 self-start">
                <img
                  className="w-[40px] h-[40px] lg:w-[60px] lg:h-[60px] rounded-full"
                  src={activity.userImage || UserImage}
                  alt={activity.userName || "user"}
                />

                <div className="flex flex-col gap-2.5">
                  <div className="text-black text-sm font-bold">
                    {activity.message}
                  </div>
                  <div className="text-Primary-Font text-xs font-medium">
                    Last Accessed On {formatDateTime(activity.createdAt)}
                  </div>
                  {/* {!!activity.courseName && (
                    <div className="text-Primary-Font text-xs font-medium">
                      Course: {activity.courseName}
                    </div>
                  )}
                  <div className="text-Primary-Font text-[11px] font-medium">
                    Type: {activity.type}
                  </div> */}
                </div>
              </div>

              {canShowViewReport(activity) && (
                <Button
                  variant="secondary"
                  className="h-[34px] md:h-[44px]"
                  disabled={loadingReportId === activity.id}
                  onClick={() => {
                    void handleReportOpen(activity);
                  }}
                >
                  {loadingReportId === activity.id ? "Loading..." : "View Report"}
                </Button>
              )}
            </div>
          ))}
          {!isLoading && data.length === 0 && (
            <div className="self-stretch p-4 bg-white rounded-2xl text-sm text-muted-foreground">
              No activity found.
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="text-sm text-Primary-Font">
              Page {currentPage} of {totalPages}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={isLoading || !canGoPrevious}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={isLoading || !canGoNext}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
      <ViewReportDialog
        open={open}
        onOpenChange={handleOpenChange}
        report={selectedReport}
      />
    </>
  );
};

export default ActivityLog;
