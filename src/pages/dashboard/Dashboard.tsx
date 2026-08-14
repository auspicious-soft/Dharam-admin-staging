import React, { useEffect, useMemo, useState } from "react";

import RecentUserActivity, {
  RecentUserActivityItem,
} from "@/components/dashboard/RecentUserActivity";
import StatsCard, { DashboardStatsData } from "@/components/dashboard/StatsCard";
import StatisticsChart from "@/components/StatisticsChart";
import TableDashboard, {
  DashboardExamDataItem,
} from "@/components/dashboard/TableDashboard";
import API from "@/services/api";
import { getAdminDisplayName } from "@/utils/auth";
import { toast } from "sonner";

type ChartPoint = {
  label: string;
  tooltipLabel?: string;
  value: number;
};

type DashboardApiData = DashboardStatsData & {
  individualDuration?: number;
  freeTrailDuration?: number;
  recentUserActivities?: RecentUserActivityItem[];
  examData?: DashboardExamDataItem[];
  activityGraph?: Array<{
    date?: string;
    count?: number;
  }>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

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

const formatGraphLabel = (value: string): string => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value.split("-")[2] ?? value;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return String(date.getDate()).padStart(2, "0");
};

const formatGraphTooltipLabel = (value: string): string => {
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const dateOnlyMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch;
    const monthIndex = Number(month) - 1;
    return `${day} ${monthNames[monthIndex] ?? month} ${year}`;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const day = String(date.getDate()).padStart(2, "0");
  return `${day} ${monthNames[date.getMonth()]} ${date.getFullYear()}`;
};

const mapActivityGraph = (value: unknown): ChartPoint[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(isRecord)
    .map((item) => ({
      label:
        typeof item.date === "string" && item.date.trim()
          ? formatGraphLabel(item.date)
          : "-",
      tooltipLabel:
        typeof item.date === "string" && item.date.trim()
          ? formatGraphTooltipLabel(item.date)
          : undefined,
      value: Math.max(0, Math.floor(pickNumber(item.count) ?? 0)),
    }));
};

const extractDashboardPayload = (responseData: unknown): DashboardApiData | null => {
  if (!isRecord(responseData) || !isRecord(responseData.data)) {
    return null;
  }

  return responseData.data as DashboardApiData;
};

const Dashboard = () => {
  const greetingName = getAdminDisplayName();
  const [selectedDays, setSelectedDays] = useState<"7" | "15" | "30">("7");
  const [dashboardData, setDashboardData] = useState<DashboardApiData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [individualDuration, setIndividualDuration] = useState("");
  const [freeTrailDuration, setFreeTrailDuration] = useState("");
  const [updatingDuration, setUpdatingDuration] = useState<
    "individual" | "freeTrail" | null
  >(null);
  const [activityGraphByDays, setActivityGraphByDays] = useState<
    Record<"7" | "15" | "30", ChartPoint[] | null>
  >({
    "7": null,
    "15": null,
    "30": null,
  });

  useEffect(() => {
    let isCancelled = false;

    const loadDashboard = async () => {
      setIsLoading(true);

      try {
        const response = await API.get("/admin/dashboard", {
          params: {
            days: Number(selectedDays),
          },
        });

        if (isCancelled) {
          return;
        }

        const payload = extractDashboardPayload(response.data as unknown);
        setDashboardData(payload);

        if (payload) {
          const mappedIndividualDuration = pickNumber(payload.individualDuration);
          const mappedFreeTrailDuration = pickNumber(payload.freeTrailDuration);
          const mappedGraph = mapActivityGraph(payload.activityGraph);

          setIndividualDuration(
            mappedIndividualDuration !== null ? String(mappedIndividualDuration) : ""
          );
          setFreeTrailDuration(
            mappedFreeTrailDuration !== null ? String(mappedFreeTrailDuration) : ""
          );
          setActivityGraphByDays((prev) => ({
            ...prev,
            [selectedDays]: mappedGraph,
          }));
        }
      } catch (error) {
        if (isCancelled) {
          return;
        }

        setActivityGraphByDays((prev) => ({
          ...prev,
          [selectedDays]: [],
        }));
        console.error("Failed to fetch /admin/dashboard:", error);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      isCancelled = true;
    };
  }, [selectedDays]);

  const statsData = useMemo<DashboardStatsData | null>(() => {
    if (!dashboardData) {
      return null;
    }

    return {
      totalUsers: dashboardData.totalUsers,
      users7DaysOld: dashboardData.users7DaysOld,
      newSubscriptionLast7Days: dashboardData.newSubscriptionLast7Days,
      todayActiveUsers: dashboardData.todayActiveUsers,
      totalModules: dashboardData.totalModules,
      totalExams: dashboardData.totalExams,
    };
  }, [dashboardData]);

  const chartData7 = activityGraphByDays["7"] ?? [];
  const chartData15 = activityGraphByDays["15"] ?? [];
  const chartData30 = activityGraphByDays["30"] ?? [];

  const handleUpdateDuration = async (field: "individual" | "freeTrail") => {
    const parsedIndividualDuration = Number(individualDuration);
    const parsedFreeTrailDuration = Number(freeTrailDuration);

    if (
      !individualDuration.trim() ||
      !freeTrailDuration.trim() ||
      !Number.isFinite(parsedIndividualDuration) ||
      !Number.isFinite(parsedFreeTrailDuration) ||
      parsedIndividualDuration < 0 ||
      parsedFreeTrailDuration < 0
    ) {
      toast.error("Please enter valid duration values.");
      return;
    }

    try {
      setUpdatingDuration(field);
      await API.put("/admin/plans-duration", {
        individualDuration: parsedIndividualDuration,
        freeTrailDuration: parsedFreeTrailDuration,
      });

      setDashboardData((prev) =>
        prev
          ? {
              ...prev,
              individualDuration: parsedIndividualDuration,
              freeTrailDuration: parsedFreeTrailDuration,
            }
          : prev
      );
      toast.success("Plan duration updated successfully.");
    } catch (error) {
      toast.error("Failed to update plan duration.");
      console.error("Failed to update /admin/plans-duration:", error);
    } finally {
      setUpdatingDuration(null);
    }
  };

  if (isLoading && !dashboardData) {
    return (
      <div className="rounded-[10px] bg-light-blue p-6 text-sm font-medium text-paragraph">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Stats Cards */} 
      <StatsCard
        data={statsData}
        greetingName={greetingName}
        isLoading={isLoading}
        individualDuration={individualDuration}
        freeTrailDuration={freeTrailDuration}
        onIndividualDurationChange={setIndividualDuration}
        onFreeTrailDurationChange={setFreeTrailDuration}
        onUpdateIndividualDuration={() => {
          void handleUpdateDuration("individual");
        }}
        onUpdateFreeTrailDuration={() => {
          void handleUpdateDuration("freeTrail");
        }}
        updatingDuration={updatingDuration}
      />

      {/* Activity + Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6"> 
        <RecentUserActivity
          activities={dashboardData?.recentUserActivities ?? null}
          isLoading={isLoading}
        />
        <StatisticsChart
          title="Statistics"
          yAxisLabel="New Purchase"
          xAxisLabel="Days"
          data7Days={chartData7}
          data15Days={chartData15}
          data30Days={chartData30}
          selectedRange={selectedDays}
          onRangeChange={setSelectedDays}
          isLoading={isLoading}
        />
      </div>
      
     <TableDashboard examData={dashboardData?.examData ?? null} isLoading={isLoading} />
    </div>
  );
};

export default Dashboard;
