import StatisticsChart from "@/components/StatisticsChart";
import React, { useEffect, useMemo, useState } from "react";
import ProgressIcon from "@/assets/progress-icon.png";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import CircularProgress from "@/components/reusableComponents/CircularProgress";
import { ExamsColumns } from "./ExamsTab/exams.columns";
import { ExamsItem } from "./ExamsTab/exams.data";
import ExamsTable from "./ExamsTab/ExamsTabTable";
import { Button } from "@/components/ui/button";

const emptyChartData: Array<{ label: string; value: number }> = [];

export type OverviewModule = {
  id: string;
  title: string;
  progress: number;
};

export type OverviewEnrollment = {
  subscriptionId?: string;
  planName?: string;
  courseName?: string;
  purchaseDate?: string;
  endDate?: string;
};

export type OverviewData = {
  fullName?: string;
  imageUrl?: string | null;
  country?: string;
  countryCode?: string;
  phoneNumber?: string;
  email?: string;
  status?: "active" | "block" | "deleted";
  coursesEnrolled?: OverviewEnrollment[];
  modules?: OverviewModule[];
  subscriptionActiveSince?: string;
  subscriptions?: OverviewEnrollment[];
  recentExamActivity?: ExamsItem[];
  progressOverTime?: Array<{ label: string; value: number }>;
};

type OverviewProps = {
  onViewAll: () => void;
  data?: OverviewData | null;
  onStatusChange?: (nextStatus: "active" | "block") => Promise<boolean>;
  isStatusUpdating?: boolean;
  selectedProgressRange?: "7" | "15" | "30";
  onProgressRangeChange?: (value: "7" | "15" | "30") => void;
};

type RestCountry = {
  idd?: {
    root?: string;
    suffixes?: string[];
  };
  name?: {
    common?: string;
  };
};

const FALLBACK_COUNTRY_NAME_BY_CODE: Record<string, string> = {
  "+1": "United States",
  "+44": "United Kingdom",
  "+61": "Australia",
  "+91": "India",
};

let countryNameByCodePromise: Promise<Map<string, string>> | null = null;

const normalizeCountryCode = (value?: string | null): string => {
  if (!value) {
    return "";
  }

  return value.replace(/\s+/g, "").trim();
};

const buildFallbackCountryMap = (): Map<string, string> =>
  new Map(
    Object.entries(FALLBACK_COUNTRY_NAME_BY_CODE).map(([code, name]) => [
      normalizeCountryCode(code),
      name,
    ])
  );

const getCountryNameByCodeMap = async (): Promise<Map<string, string>> => {
  if (!countryNameByCodePromise) {
    countryNameByCodePromise = (async () => {
      const fallbackMap = buildFallbackCountryMap();

      try {
        const response = await fetch(
          "https://restcountries.com/v3.1/all?fields=idd,name"
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch country names by code: ${response.status}`
          );
        }

        const countries = (await response.json()) as RestCountry[];
        const countryMap = new Map<string, string>();

        countries.forEach((country) => {
          const root = country.idd?.root;
          const suffixes = country.idd?.suffixes;
          const countryName = country.name?.common?.trim();

          if (
            !root ||
            !countryName ||
            !Array.isArray(suffixes) ||
            suffixes.length === 0
          ) {
            return;
          }

          suffixes.forEach((suffix) => {
            if (typeof suffix !== "string" || !suffix.trim()) {
              return;
            }

            const code = normalizeCountryCode(`${root}${suffix}`);
            if (code && !countryMap.has(code)) {
              countryMap.set(code, countryName);
            }
          });
        });

        if (countryMap.size === 0) {
          return fallbackMap;
        }

        fallbackMap.forEach((name, code) => {
          if (!countryMap.has(code)) {
            countryMap.set(code, name);
          }
        });

        return countryMap;
      } catch (error) {
        console.error("Failed to resolve country names by code:", error);
        return fallbackMap;
      }
    })();
  }

  return countryNameByCodePromise;
};

const resolveCountryNameFromCode = (
  countryCode?: string,
  countryMap?: Map<string, string>
): string | null => {
  const normalizedCode = normalizeCountryCode(countryCode);
  if (!normalizedCode) {
    return null;
  }

  if (countryMap?.has(normalizedCode)) {
    return countryMap.get(normalizedCode) ?? null;
  }

  const plusCode = normalizedCode.startsWith("+")
    ? normalizedCode
    : `+${normalizedCode}`;
  if (countryMap?.has(plusCode)) {
    return countryMap.get(plusCode) ?? null;
  }

  if (/^[A-Za-z]{2}$/.test(normalizedCode)) {
    try {
      const display = new Intl.DisplayNames(["en"], { type: "region" }).of(
        normalizedCode.toUpperCase()
      );
      return display || null;
    } catch {
      return null;
    }
  }

  return null;
};

const toDateFromDdMmYyyy = (value: string): number => {
  const [day, month, year] = value.split("-").map(Number);
  if (!day || !month || !year) {
    return 0;
  }

  return new Date(year, month - 1, day).getTime();
};

const formatDate = (value?: string) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
};

const formatDateWithSlash = (value?: string) => {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
};

const Overview = ({
  onViewAll,
  data,
  onStatusChange,
  isStatusUpdating = false,
  selectedProgressRange = "7",
  onProgressRangeChange,
}: OverviewProps) => {
  const [active, setActive] = useState<"active" | "block" | "deleted">(
    data?.status ?? "active"
  );
  const [resolvedCountryName, setResolvedCountryName] = useState<string | null>(
    null
  );

  const columns = useMemo(
    () =>
      ExamsColumns((exam) => {
        console.log("View exam:", exam);
      }),
    []
  );

  useEffect(() => {
    if (data?.status) {
      setActive(data.status);
    }
  }, [data?.status]);

  useEffect(() => {
    let isCancelled = false;

    if (data?.country) {
      setResolvedCountryName(null);
      return () => {
        isCancelled = true;
      };
    }

    const code = normalizeCountryCode(data?.countryCode);
    if (!code) {
      setResolvedCountryName(null);
      return () => {
        isCancelled = true;
      };
    }

    const loadCountryName = async () => {
      const countryMap = await getCountryNameByCodeMap();
      if (isCancelled) {
        return;
      }

      setResolvedCountryName(resolveCountryNameFromCode(code, countryMap));
    };

    void loadCountryName();

    return () => {
      isCancelled = true;
    };
  }, [data?.country, data?.countryCode]);

  const handleStatusChange = async (value: string) => {
    if (value !== "active" && value !== "block") {
      return;
    }

    if (value === active) {
      return;
    }

    const previousStatus = active;
    setActive(value);

    if (!onStatusChange) {
      return;
    }

    const updated = await onStatusChange(value);
    if (!updated) {
      setActive(previousStatus);
    }
  };

  const displayName = data?.fullName || "-";
  const avatarInitial = (data?.fullName?.trim()?.charAt(0) || "U").toUpperCase();
  const displayEmail = data?.email || "-";
  const displayPhone =
    data?.phoneNumber && data?.countryCode
      ? `${data.countryCode} ${data.phoneNumber}`
      : data?.phoneNumber || "-";

  const courseTags = (data?.coursesEnrolled ?? [])
    .map((item) => item.courseName?.trim())
    .filter((value): value is string => Boolean(value));

  const lastAccessedModules = data?.modules ?? [];
  const subscriptionRows = (data?.subscriptions ?? []).filter((subscription) =>
    Boolean(subscription.courseName?.trim())
  );
  const activeSince = formatDate(data?.subscriptionActiveSince);
  const displayCountry =
    data?.country || resolvedCountryName || data?.countryCode || "-";

  const recentExams = useMemo(() => {
    const source = data?.recentExamActivity ?? [];

    return [...source]
      .sort((a, b) => toDateFromDdMmYyyy(b.date) - toDateFromDdMmYyyy(a.date))
      .slice(0, 5);
  }, [data?.recentExamActivity]);

  const progressOverTime = data?.progressOverTime ?? [];
  const chartData7Days = progressOverTime.slice(-7);
  const chartData15Days = progressOverTime.slice(-15);
  const chartData30Days = progressOverTime.slice(-30);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 lg:grid-cols-[2.33fr_2fr] gap-6">
        <div className="p-4 bg-light-blue rounded-[10px] flex flex-col gap-6">
          <div className="self-stretch inline-flex justify-between items-center gap-">
            <div className="flex justify-start items-center gap-4">
              {data?.imageUrl ? (
                <img
                  className="w-[40px] h-[40px] md:w-[60px] md:h-[60px] rounded-full object-cover"
                  src={data.imageUrl}
                  alt={displayName}
                />
              ) : (
                <div className="w-[40px] h-[40px] md:w-[60px] md:h-[60px] rounded-full bg-primary_blue text-white font-bold text-sm md:text-xl flex items-center justify-center uppercase">
                  {avatarInitial}
                </div>
              )}
              <div className="text-Black-000 text-xl md:text-2xl font-bold font-['Plus_Jakarta_Sans']">
                {displayName}
              </div>
            </div>
            <div className="flex justify-center items-center gap-1.5">
              {active === "deleted" ? (
                <div className="bg-[#F50927] border border-[#F50927] text-white text-xs rounded-full px-3 py-2 outline-none w-[92px] text-center">
                  Deleted
                </div>
              ) : (
                <Select
                  disabled={isStatusUpdating}
                  value={active}
                  onValueChange={(value) => {
                    void handleStatusChange(value);
                  }}
                >
                  <SelectTrigger className="bg-[#F50927] border border-[#F50927] text-white text-xs rounded-full px-3 py-2 outline-none w-[92px]">
                    <SelectValue placeholder="Active" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="block">Block</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <Label>Courses Enrolled</Label>
            <div className="flex flex-wrap gap-[6px]">
              {courseTags.length > 0 ? (
                courseTags.map((tag, index) => (
                  <div
                    key={`${tag}-${index}`}
                    className="px-5 py-[2px] bg-primary_blue rounded-[99px] inline-flex justify-center items-center gap-2.5"
                  >
                    <div className="text-white text-sm font-semibold uppercase">
                      {tag}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-Desc-464646 text-sm font-semibold leading-6">
                  No courses enrolled
                </div>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="flex flex-col gap-[10px]">
              <Label>Email Address</Label>
              <div className="text-Desc-464646 text-base font-semibold leading-6">
                {displayEmail}
              </div>
            </div>
            <div className="flex flex-col gap-[10px]">
              <Label>Phone Number</Label>
              <div className="text-Desc-464646 text-base font-semibold leading-6">
                {displayPhone}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <Label>Country</Label>
            <div className="text-Desc-464646 text-base font-semibold leading-6">
              {displayCountry}
            </div>
          </div>
        </div>
        <StatisticsChart
          title="Progress Over Time"
          yAxisLabel="Time spent"
          xAxisLabel="Days"
          data7Days={chartData7Days.length > 0 ? chartData7Days : emptyChartData}
          data15Days={chartData15Days.length > 0 ? chartData15Days : emptyChartData}
          data30Days={chartData30Days.length > 0 ? chartData30Days : emptyChartData}
          selectedRange={selectedProgressRange}
          onRangeChange={onProgressRangeChange}
        />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-4 bg-light-blue rounded-[10px] flex flex-col gap-6">
          <div className="flex flex-col gap-5">
            <h3 className="text-black text-xl font-bold">Course Progress</h3>
            <div className="flex flex-col gap-2">
              <Label>Last Accessed Module</Label>
              <div className="flex flex-wrap flex-col gap-[6px]">
                {lastAccessedModules.length > 0 ? (
                  lastAccessedModules.map((module) => (
                    <div
                      key={module.id}
                      className="flex items-center w-full justify-between bg-white rounded-[8px] p-2"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div className="flex items-center justify-center bg-light-blue rounded-full p-1">
                          <img
                            src={ProgressIcon}
                            alt="ProgressIcon"
                            className="w-6 h-6 object-contain"
                          />
                        </div>
                        <p className="text-dark-bg text-sm font-semibold">
                          {module.title}
                        </p>
                      </div>
                      <CircularProgress value={module.progress} />
                    </div>
                  ))
                ) : (
                  <div className="text-Desc-464646 text-sm font-semibold leading-6">
                    No course progress available
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-6 ">
          <div className="p-4 bg-light-blue rounded-[10px] flex flex-col gap-6 max-h-[400px] overflow-y-auto">
            <div className="flex flex-col md:flex-row gap-2 items-center justify-between w-full md:w-auto">
              <h3 className="text-black text-xl font-bold w-full md:w-auto">
                Subscription Details
              </h3>
              <div className="text-[#1c2329] text-xs font-normal leading-5 w-full md:w-auto">
                Active Since {activeSince}
              </div>
            </div>
            {subscriptionRows.length > 0 ? (
              subscriptionRows.map((subscription, index) => (
                <div
                  key={`${subscription.subscriptionId ?? "subscription"}-${index}`}
                  className="flex flex-col md:flex-row gap-5 items-center justify-between"
                >
                  <div className="flex flex-col gap-2 flex-1 w-full md:w-auto">
                    <div className="text-Desc-464646 text-lg font-semibold leading-6">
                      {subscription.planName || "-"}
                    </div>
                    <div className="flex flex-warp gap-2">
                      <div className="px-5 py-2.5 bg-primary_blue rounded-[99px] text-white text-xs font-semibold">
                        {subscription.courseName || "-"}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 w-full md:w-auto">
                    <Label>Start - End</Label>
                    <div className="text-Desc-464646 text-sm font-semibold leading-6">
                      {formatDateWithSlash(subscription.purchaseDate)} - {formatDateWithSlash(subscription.endDate)}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-Desc-464646 text-sm font-semibold leading-6">
                No subscriptions available
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="p-4 bg-light-blue rounded-[10px] flex flex-col gap-6">
        <div className="flex flex-col md:flex-row gap-2 items-center justify-between w-full md:w-auto">
          <h3 className="text-black text-xl font-bold w-full md:w-auto">
            Recent Exam Activity
          </h3>
          <Button variant="secondary" onClick={onViewAll} className="h-[44px]">
            View All
          </Button>
        </div>
        <ExamsTable data={recentExams} columns={columns} />
      </div>
    </div>
  );
};

export default Overview;
