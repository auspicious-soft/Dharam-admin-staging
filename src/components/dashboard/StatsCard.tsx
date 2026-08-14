import {
  Activity,
  BookStack,
  CardWallet,
  Clock,
  EditPencil,
  TaskList,
  Timer,
  User,
  UserPlus,
} from "iconoir-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
type StatItem = {
  id: number;
  value: number | string;
  label: string;
  icon: React.ReactNode;
};

export type DashboardStatsData = {
  totalUsers?: number;
  users7DaysOld?: number;
  newSubscriptionLast7Days?: number;
  todayActiveUsers?: number;
  totalModules?: number;
  totalExams?: number;
};

type Props = {
  data?: DashboardStatsData | null;
  greetingName?: string;
  isLoading?: boolean;
  individualDuration?: string;
  freeTrailDuration?: string;
  onIndividualDurationChange?: (value: string) => void;
  onFreeTrailDurationChange?: (value: string) => void;
  onUpdateIndividualDuration?: () => void;
  onUpdateFreeTrailDuration?: () => void;
  updatingDuration?: "individual" | "freeTrail" | null;
};

const StatsCard = ({
  data,
  greetingName = "User",
  isLoading = false,
  individualDuration = "",
  freeTrailDuration = "",
  onIndividualDurationChange,
  onFreeTrailDurationChange,
  onUpdateIndividualDuration,
  onUpdateFreeTrailDuration,
  updatingDuration = null,
}: Props) => {
  const [editingDuration, setEditingDuration] = useState<
    "individual" | "freeTrail" | null
  >(null);

  const statsData: StatItem[] = [
    {
      id: 1,
      value: data?.totalUsers ?? 0,
      label: "Total Users",
      icon: <User width={14} height={14} />,
    },
    {
      id: 2,
      value: data?.users7DaysOld ?? 0,
      label: "New Users (Last 7 Days)",
      icon: <UserPlus width={14} height={14} />,
    },
    {
      id: 3,
      value: data?.newSubscriptionLast7Days ?? 0,
      label: "New Subscriptions (Last 7 Days)",
      icon: <CardWallet width={14} height={14} />,
    },
    {
      id: 4,
      value: data?.todayActiveUsers ?? 0,
      label: "Active Today",
      icon: <Activity width={14} height={14} />,
    },
    {
      id: 5,
      value: data?.totalModules ?? 0,
      label: "Total Modules",
      icon: <BookStack width={14} height={14} />,
    },
    {
      id: 6,
      value: data?.totalExams ?? 0,
      label: "Total Exams",
      icon: <TaskList width={14} height={14} />,
    },
  ];

  const editableDurationCards = [
    {
      id: "individual-duration",
      value: individualDuration,
      label: "Individual Purchase Duration",
      unit: "Months",
      icon: <Clock width={14} height={14} />,
      onChange: onIndividualDurationChange,
      onUpdate: () => {
        onUpdateIndividualDuration?.();
        setEditingDuration(null);
      },
      onEdit: () => setEditingDuration("individual"),
      isEditing: editingDuration === "individual",
      isUpdating: updatingDuration === "individual",
    },
    {
      id: "free-trial-duration",
      value: freeTrailDuration,
      label: "Free Trial Duration",
      unit: "Days",
      icon: <Timer width={14} height={14} />,
      onChange: onFreeTrailDurationChange,
      onUpdate: () => {
        onUpdateFreeTrailDuration?.();
        setEditingDuration(null);
      },
      onEdit: () => setEditingDuration("freeTrail"),
      isEditing: editingDuration === "freeTrail",
      isUpdating: updatingDuration === "freeTrail",
    },
  ];

  return (
    <div className="flex flex-col gap-3.5">
      {/* Header */}
      <h2 className="text-black text-lg font-bold">
        Hello, {greetingName}
      </h2>

      {/* Stats */}
      {isLoading ? (
        <div className="rounded-[10px] bg-light-blue p-4 text-sm font-medium text-paragraph">
          Loading stats...
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 py-5">
        {statsData.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-1 "
          >
            <div className="flex items-center gap-2 md:gap-5">
              {/* Icon */}
              <div className="w-6 h-6 relative bg-primary_blue rounded-[5px] text-white flex items-center justify-center">
                 {item.icon}
              </div>

              {/* Value */}
              <div className="text-[#10375c] text-2xl md:text-3xl font-bold">
                {item.value}
              </div>
            </div>

            {/* Label */}
            <div className="text-Primary-Font text-xs font-medium">
              {item.label}
            </div>
          </div>
        ))}
        {editableDurationCards.map((item) => (
          <div key={item.id} className="flex flex-col gap-1">
            <div className="flex items-center gap-2 md:gap-5">
              <div className="w-6 h-6 relative bg-primary_blue rounded-[5px] text-white flex items-center justify-center">
                {item.icon}
              </div>
              {item.isEditing ? (
                <div className="flex items-center gap-2 min-w-0">
                  <Input
                    type="number"
                    min="1"
                    value={item.value}
                    onChange={(event) => item.onChange?.(event.target.value)}
                    className="h-9 w-20 rounded-[10px] px-2 py-1 text-lg font-bold text-[#10375c]"
                    autoFocus
                  />
                  <span className="text-[#10375c] text-sm font-bold">
                    {item.unit}
                  </span>
                </div>
              ) : (
                <div className="text-[#10375c] text-2xl md:text-3xl font-bold">
                  {item.value || 0}
                  <span className="ml-1 text-sm md:text-base font-semibold">
                    {item.unit}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="text-Primary-Font text-xs font-medium">
                {item.label}
              </div>
              {item.isEditing ? (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto px-0 py-0 text-xs"
                  onClick={item.onUpdate}
                  disabled={item.isUpdating}
                >
                  {item.isUpdating ? "Updating..." : "Update"}
                </Button>
              ) : (
                <button
                  type="button"
                  className="h-6 w-6 inline-flex items-center justify-center rounded-full text-primary_blue hover:bg-[#EAF6FF]"
                  onClick={item.onEdit}
                  aria-label={`Edit ${item.label}`}
                >
                  <EditPencil className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  );
};

export default StatsCard;
