import { useNavigate } from "react-router-dom";
import SubscriptionBg from "@/assets/subscription-bg.jpg";
import { EditPencil } from "iconoir-react";
import { SubscriptionPlan } from "./subscription.types";

const parsePlanDescriptionHtml = (value: string): string => {
  if (!value) {
    return "";
  }

  if (!value.includes("&lt;") && !value.includes("&gt;")) {
    return value;
  }

  const textarea = document.createElement("textarea");
  textarea.innerHTML = value;
  return textarea.value;
};

const SubscriptionCard = ({
  plan,
  courseId,
}: {
  plan: SubscriptionPlan;
  courseId: string;
}) => {
  const navigate = useNavigate();
  const formattedPrice =
    typeof plan.price === "number"
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: plan.price % 1 === 0 ? 0 : 2,
        }).format(plan.price)
      : null;
  const planDescriptionHtml = parsePlanDescriptionHtml(plan.description);

  const renderFeature = (feature: SubscriptionPlan["features"][number]) => {
    const isCountFeature = typeof feature.attempts === "number";
    const featureValue = isCountFeature
      ? String(feature.attempts)
      : feature.enabled
        ? "True"
        : "False";

    return (
      <div key={feature.key} className="space-y-2">
        <div className="self-stretch justify-start text-paragraph text-sm font-medium">
          {feature.label}: {featureValue}
        </div>

        {feature.items && feature.items.length > 0 && (
          <ul className="self-stretch justify-start text-paragraph text-xs font-medium list-disc ml-6">
            {feature.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <div className="rounded-[20px] bg-[#F0F8FF]">
      <div
        className="flex justify-between items-center py-5 px-6 rounded-t-[20px]"
        style={{
          backgroundImage: `url(${SubscriptionBg})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <div className="min-w-0">
          <h3 className="justify-start text-white text-2xl font-semibold">
            {plan.name}
          </h3>
          {formattedPrice && (
            <p className="mt-1 text-sm font-semibold text-white/90">
              Price: {formattedPrice}
            </p>
          )}
        </div>

        <button
          onClick={() =>
            navigate(`/subscription-management/edit/${plan.id}/${courseId}`, {
              state: { plan },
            })
          }
          className="w-9 h-9 shrink-0 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white"
        >
          <EditPencil className="w-[18px]" />
        </button>
      </div>
      <div className="flex flex-col gap-4 p-4">
        <div className="space-y-3 text-sm">
          <div className="space-y-2">
            <div className="self-stretch justify-start text-paragraph text-sm font-medium">
              Plan Description
            </div>
            <div
              className="prose prose-slate max-w-none tinymce-content text-paragraph text-base"
              dangerouslySetInnerHTML={{ __html: planDescriptionHtml }}
            />
          </div>
          {plan.features.map(renderFeature)}
        </div>
      </div>
    </div>
  );
};

export default SubscriptionCard;
