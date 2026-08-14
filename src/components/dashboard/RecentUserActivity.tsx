import UserImage from "../../assets/user-img.png"
type ActivityItem = {
  id: number;
  user: string;
  action: string;
  date: string;
  time: string;
  avatar: string;
  score?: string; // optional (only for exams)
  isMessageAbsolute?: boolean;
};

export type RecentUserActivityItem = {
  type?: string;
  userName?: string;
  image?: string | null;
  message?: string;
  updatedAt?: string;
};

type Props = {
  activities?: RecentUserActivityItem[] | null;
  isLoading?: boolean;
};

const resolveAvatarUrl = (value?: string | null): string => {
  if (!value || !value.trim()) {
    return UserImage;
  }

  const trimmed = value.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  const bucketBaseUrl = import.meta.env.VITE_AWS_BUCKET_PATH;
  if (typeof bucketBaseUrl === "string" && bucketBaseUrl.trim()) {
    return `${bucketBaseUrl}${trimmed}`;
  }

  return trimmed;
};

const formatDateTimeParts = (value?: string) => {
  if (!value) {
    return { date: "-", time: "-" };
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { date: "-", time: "-" };
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return {
    date: `${day}/${month}/${year}`,
    time: `${hours}:${minutes}`,
  };
};

const RecentUserActivity = ({ activities, isLoading = false }: Props) => {
  const feed: ActivityItem[] =
    activities?.slice(0, 5).map((item, index) => {
      const { date, time } = formatDateTimeParts(item.updatedAt);
      return {
        id: index + 1,
        user: item.userName?.trim() || "User",
        action: item.message?.trim() || "Did an activity",
        date,
        time,
        avatar: resolveAvatarUrl(item.image),
        score: undefined,
        isMessageAbsolute: true,
      };
    }) ?? [];

  return (
    <div className="p-4 bg-light-blue rounded-[10px] flex flex-col gap-4">
      <h2 className="text-black text-lg font-bold">
        Recent User Activity
      </h2>

      {isLoading ? (
        <div className="rounded-lg bg-white px-3 py-4 text-sm font-medium text-paragraph">
          Loading recent activity...
        </div>
      ) : feed.length === 0 ? (
        <div className="rounded-lg bg-white px-3 py-4 text-sm font-medium text-paragraph">
          No recent activity found.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {feed.map((item) => (
            <div
              key={item.id}
              className="pl-2 pr-4 py-2 bg-white rounded-lg flex justify-between items-center"
            >
              <div className="flex items-center gap-2.5">
                <img
                  src={item.avatar}
                  alt={item.user}
                  className="w-[41px] h-[41px] rounded-full"
                />

                <div className="flex flex-col gap-1">
                  <div className="text-black text-sm font-semibold">
                    {item.isMessageAbsolute ? item.action : `${item.user} ${item.action}`}
                  </div>
                  <div className="text-paragraph text-xs font-medium flex">
                    {item.date} & {item.time}
                  </div>
                </div>
              </div>

              {/* Right side (optional score) */}
              {item.score && (
                <div className="text-paragraph text-xs font-medium">
                  {item.score}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecentUserActivity;
