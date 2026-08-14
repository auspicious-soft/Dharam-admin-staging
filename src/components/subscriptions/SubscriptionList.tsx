import { useEffect, useState } from "react";
import { getPlans } from "./subscription.api";
import SubscriptionCard from "./SubscriptionCard";
import { SubscriptionPlan } from "./subscription.types";

interface ApiSubscriptionPlan {
  [key: string]: unknown;
  _id?: string;
  planName?: string;
  planDescription?: string | null;
  questionOfTheDay?: boolean;
  applicationSupport?: boolean;
  domainAndTask?: boolean;
  flashCards?: boolean;
  digitalStudyMaterial?: boolean;
  expertVideoModule?: boolean;
  practiceExams?: number | string[] | null;
  mockExams?: number | string[] | null;
  stripePrice?: number | string | null;
  price?: number | string | null;
  amount?: number | string | null;
  newAmount?: number | string | null;
  status?: string;
}

const pickNumber = (...values: unknown[]): number | undefined => {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value.replace(/[$,\s]/g, ""));
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return undefined;
};

const toCount = (value: unknown): number => {
  if (Array.isArray(value)) {
    return value.length;
  }

  if (typeof value === "number" && value > 0) {
    return value;
  }

  return 0;
};

const mapApiPlansToUi = (raw: unknown): SubscriptionPlan[] => {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .map((plan, index): SubscriptionPlan => {
      const item = plan as ApiSubscriptionPlan;
      const practiceExams = toCount(item.practiceExams);
      const mockExams = toCount(item.mockExams);

      return {
        id: item?._id ?? index + 1,
        name: item?.planName || `Plan ${index + 1}`,
        price: pickNumber(
          item?.stripePrice,
          item?.price,
          item?.amount,
          item?.newAmount
        ),
        description:
          typeof item?.planDescription === "string"
            ? item.planDescription
            : "<p>Plan benefits shown above.</p>",
        features: [
          {
            key: "digitalStudyMaterial",
            label: "Lessons and Videos",
            enabled: Boolean(item?.digitalStudyMaterial),
          },
          {
            key: "mock",
            label: "Full length Mock Exams",
            enabled: true,
            attempts: mockExams,
          },
          {
            key: "practice",
            label: "Practice Questions",
            enabled: true,
            attempts: practiceExams,
          },
          {
            key: "applicationSupport",
            label: "Application Support",
            enabled: Boolean(item?.applicationSupport),
          },
          {
            key: "domainsTasks",
            label: "Domains and Tasks",
            enabled: Boolean(item?.domainAndTask),
          },
          {
            key: "flashCards",
            label: "Flashcards",
            enabled: Boolean(item?.flashCards),
          },
          {
            key: "expertVideoModule",
            label: "Exam Strategy",
            enabled: Boolean(item?.expertVideoModule),
          },
          {
            key: "qod",
            label: "Question of the Day",
            enabled: Boolean(item?.questionOfTheDay),
          },
        ],
        raw: { ...item },
      };
    })
    .filter((plan, idx) => Boolean(plan.name) && (raw[idx] as ApiSubscriptionPlan)?.status !== "INACTIVE");
};

const SubscriptionList = ({
  months,
  courseId,
}: {
  months: 1 | 3;
  courseId: string;
}) => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!courseId) {
      setPlans([]);
      return;
    }

    let mounted = true;

    const fetchPlans = async () => {
      setLoading(true);

      try {
        const response = await getPlans(months, courseId);

        const rawPlans = response?.data ?? response?.plans ?? response;
        const mappedPlans = mapApiPlansToUi(rawPlans);

        if (mounted) {
          setPlans(mappedPlans);
        }
      } catch (error) {
        console.error("Failed to fetch plans:", error);
        if (mounted) {
          setPlans([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchPlans();

    return () => {
      mounted = false;
    };
  }, [months, courseId]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {loading
        ? Array.from({ length: 3 }).map((_, index) => (
            <div
              key={`plan-skeleton-${index}`}
              className="rounded-[20px] border border-[#E4ECF2] overflow-hidden animate-pulse"
            >
              <div className="h-[88px] bg-[#DDE7EF]" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-[#E8EEF4] rounded w-4/5" />
                <div className="h-4 bg-[#E8EEF4] rounded w-3/5" />
                <div className="h-4 bg-[#E8EEF4] rounded w-2/3" />
                <div className="h-20 bg-[#F1F5F9] rounded mt-2" />
              </div>
            </div>
          ))
        : plans.map((plan) => (
            <SubscriptionCard key={plan.id} plan={plan} courseId={courseId} />
          ))}
    </div>
  );
};

export default SubscriptionList;
