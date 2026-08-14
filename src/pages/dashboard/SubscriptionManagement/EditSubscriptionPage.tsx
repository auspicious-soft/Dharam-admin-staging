"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import CourseSelect from "@/components/reusableComponents/CourseSelect";
import { subscriptionPlans } from "@/components/subscriptions/subscription.data";
import { SubscriptionPlan } from "@/components/subscriptions/subscription.types";
import {
  getExamData,
  updatePlan,
  updatePlanPrice,
  UpdatePlanPayload,
} from "@/components/subscriptions/subscription.api";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import RichTextEditor from "@/components/reusableComponents/RichTextEditor";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const planFieldLabels: Record<string, string> = {
  planDescription: "Plan Description",
  digitalStudyMaterial: "Lessons and Videos",
  mockExams: "Full length Mock Exams",
  practiceExams: "Practice Questions",
  applicationSupport: "Application Support",
  domainAndTask: "Domains and Tasks",
  flashCards: "Flashcards",
  expertVideoModule: "Exam Strategy",
  questionOfTheDay: "Question of the Day",
};

const planFieldOrder: Record<string, number> = {
  planDescription: 1,
  digitalStudyMaterial: 2,
  mockExams: 3,
  practiceExams: 4,
  applicationSupport: 5,
  domainAndTask: 6,
  flashCards: 7,
  expertVideoModule: 8,
  questionOfTheDay: 9,
  status: 99,
};

const prettifyKey = (key: string) =>
  planFieldLabels[key] ??
  (key === "digitalStudyMaterial"
    ? "Lessons and Videos"
    : key
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replace(/_/g, " ")
        .replace(/^\w/, (char) => char.toUpperCase()));

const getPlanFieldOrder = (key: string) => planFieldOrder[key] ?? 90;

type ExamOption = {
  id: string;
  name: string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (!isRecord(error) || !isRecord(error.response) || !isRecord(error.response.data)) {
    return fallback;
  }

  const message = error.response.data.message;
  return typeof message === "string" && message.trim() ? message : fallback;
};

const pickString = (...values: unknown[]) => {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value;
    }
  }

  return "";
};

const pickNumber = (...values: unknown[]): number | null => {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }

    if (typeof value === "string" && value.trim()) {
      const normalizedValue = value.replace(/[$,\s]/g, "");
      const parsed = Number(normalizedValue);
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
};

const getPlanPriceValue = (fields: Record<string, unknown>): string => {
  const price = pickNumber(
    fields.stripePrice,
    fields.price,
    fields.amount,
    fields.newAmount
  );

  return price !== null ? String(price) : "";
};

const getPlanFieldsWithDefaults = (fields: Record<string, unknown>) => ({
  questionOfTheDay: false,
  applicationSupport: false,
  domainAndTask: false,
  flashCards: false,
  digitalStudyMaterial: false,
  expertVideoModule: false,
  ...fields,
});

const mapToExamOptions = (items: unknown[]): ExamOption[] => {
  const uniqueMap = new Map<string, ExamOption>();

  items.forEach((item) => {
    if (!isRecord(item)) {
      return;
    }

    const id = pickString(item._id, item.id, item.examId, item.value);
    if (!id) {
      return;
    }

    const name = pickString(
      item.name,
      item.examName,
      item.title,
      item.practiceExamName,
      item.mockExamName,
      id
    );

    if (!uniqueMap.has(id)) {
      uniqueMap.set(id, { id, name });
    }
  });

  return Array.from(uniqueMap.values());
};

const pickFirstArray = (
  source: Record<string, unknown>,
  keys: string[]
): unknown[] => {
  for (const key of keys) {
    const value = source[key];
    if (Array.isArray(value)) {
      return value;
    }
  }

  return [];
};

const extractExamOptions = (raw: unknown): {
  practice: ExamOption[];
  mock: ExamOption[];
} => {
  if (!isRecord(raw)) {
    return { practice: [], mock: [] };
  }

  const root = raw;
  const data = isRecord(root.data) ? root.data : root;

  let practiceItems = pickFirstArray(data, [
    "practiceTests",
    "practiceExams",
    "practiceExam",
    "practice",
    "practiceData",
  ]);
  let mockItems = pickFirstArray(data, ["mockExams", "mockExam", "mock", "mockData"]);

  if (practiceItems.length === 0) {
    practiceItems = pickFirstArray(root, [
      "practiceTests",
      "practiceExams",
      "practiceExam",
      "practice",
      "practiceData",
    ]);
  }

  if (mockItems.length === 0) {
    mockItems = pickFirstArray(root, ["mockExams", "mockExam", "mock", "mockData"]);
  }

  if (practiceItems.length === 0 || mockItems.length === 0) {
    const combined = pickFirstArray(data, ["data", "examData", "exams"]);
    if (combined.length > 0) {
      const practiceFromCombined: unknown[] = [];
      const mockFromCombined: unknown[] = [];

      combined.forEach((item) => {
        if (!isRecord(item)) {
          return;
        }

        const type = pickString(item.type, item.examType).toUpperCase();
        if (type.includes("PRACTICE")) {
          practiceFromCombined.push(item);
          return;
        }

        if (type.includes("MOCK")) {
          mockFromCombined.push(item);
        }
      });

      if (practiceItems.length === 0) {
        practiceItems = practiceFromCombined;
      }

      if (mockItems.length === 0) {
        mockItems = mockFromCombined;
      }
    }
  }

  return {
    practice: mapToExamOptions(practiceItems),
    mock: mapToExamOptions(mockItems),
  };
};

const extractSelectedExamIds = (value: unknown): string[] => {
  if (typeof value === "string") {
    return value ? [value] : [];
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (isRecord(item)) {
          return pickString(item._id, item.id, item.examId, item.value);
        }

        return "";
      })
      .filter((id): id is string => Boolean(id));
  }

  if (isRecord(value)) {
    const id = pickString(value._id, value.id, value.examId, value.value);
    return id ? [id] : [];
  }

  return [];
};

const normalizeForSnapshot = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(normalizeForSnapshot);
  }

  if (isRecord(value)) {
    return Object.keys(value)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = normalizeForSnapshot(value[key]);
        return acc;
      }, {});
  }

  return value;
};

const createEditSnapshot = (
  fields: Record<string, unknown>,
  practiceExamIds: string[],
  mockExamIds: string[]
): string =>
  JSON.stringify({
    fields: normalizeForSnapshot(fields),
    practiceExamIds: [...practiceExamIds].sort(),
    mockExamIds: [...mockExamIds].sort(),
  });

/* ------------------------------------------------------------------ */
/* Component                                                          */
/* ------------------------------------------------------------------ */
const EditSubscriptionPage = () => {
  const { id, courseId: courseIdParam } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const planFromState = (location.state as { plan?: SubscriptionPlan } | null)?.plan;
  const fallbackPlan = subscriptionPlans.find((p) => String(p.id) === String(id));
  const plan =
    planFromState && String(planFromState.id) === String(id)
      ? planFromState
      : fallbackPlan;

  const [allFields, setAllFields] = useState<Record<string, unknown>>({});
  const [practiceExamOptions, setPracticeExamOptions] = useState<ExamOption[]>([]);
  const [mockExamOptions, setMockExamOptions] = useState<ExamOption[]>([]);
  const [selectedPracticeExamIds, setSelectedPracticeExamIds] = useState<string[]>([]);
  const [selectedMockExamIds, setSelectedMockExamIds] = useState<string[]>([]);
  const [examDataLoading, setExamDataLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [planPrice, setPlanPrice] = useState("");
  const [priceSaving, setPriceSaving] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState("");
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [pendingNavigationPath, setPendingNavigationPath] = useState<string | null>(null);
  const [pendingBackNavigation, setPendingBackNavigation] = useState(false);
  const allowNavigationRef = useRef(false);

  const planCourseId = useMemo(() => {
    if (plan?.raw && typeof plan.raw.courseId === "string") {
      return plan.raw.courseId;
    }

    return "";
  }, [plan]);

  const resolvedCourseId = useMemo(
    () => (courseIdParam ?? "").trim() || planCourseId,
    [courseIdParam, planCourseId]
  );

  useEffect(() => {
    if (!plan) return;

    const planRaw = plan.raw && Object.keys(plan.raw).length > 0 ? plan.raw : null;
    if (planRaw) {
      const practiceExamIds = extractSelectedExamIds(planRaw.practiceExams);
      const mockExamIds = extractSelectedExamIds(planRaw.mockExams);
      const planFields = getPlanFieldsWithDefaults(planRaw);

      setAllFields(planFields);
      setPlanPrice(getPlanPriceValue(planFields));
      setSelectedPracticeExamIds(practiceExamIds);
      setSelectedMockExamIds(mockExamIds);
      setInitialSnapshot(createEditSnapshot(planFields, practiceExamIds, mockExamIds));
      return;
    }

    const fallbackFields = {
      id: plan.id,
      level: 0,
      planName: plan.name,
      planDescription: plan.description,
      status: "ACTIVE",
      questionOfTheDay: false,
      applicationSupport: false,
      domainAndTask: false,
      flashCards: false,
      digitalStudyMaterial: false,
      expertVideoModule: false,
    };

    setAllFields(fallbackFields);
    setPlanPrice("");
    setSelectedPracticeExamIds([]);
    setSelectedMockExamIds([]);
    setInitialSnapshot(createEditSnapshot(fallbackFields, [], []));
  }, [plan]);

  const currentSnapshot = useMemo(
    () => createEditSnapshot(allFields, selectedPracticeExamIds, selectedMockExamIds),
    [allFields, selectedPracticeExamIds, selectedMockExamIds]
  );
  const hasUnsavedChanges = Boolean(initialSnapshot) && currentSnapshot !== initialSnapshot;

  useEffect(() => {
    if (!hasUnsavedChanges) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [hasUnsavedChanges]);

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      if (!hasUnsavedChanges || allowNavigationRef.current) {
        return;
      }

      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }

      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin) {
        return;
      }

      const nextPath = `${url.pathname}${url.search}${url.hash}`;
      const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (nextPath === currentPath) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      setPendingBackNavigation(false);
      setPendingNavigationPath(nextPath);
      setLeaveDialogOpen(true);
    };

    document.addEventListener("click", handleDocumentClick, true);

    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (!resolvedCourseId) {
      setPracticeExamOptions([]);
      setMockExamOptions([]);
      return;
    }

    let mounted = true;

    const fetchExamOptions = async () => {
      try {
        setExamDataLoading(true);
        const response = await getExamData(resolvedCourseId);
        const { practice, mock } = extractExamOptions(response);

        if (!mounted) {
          return;
        }

        setPracticeExamOptions(practice);
        setMockExamOptions(mock);
      } catch (error) {
        console.error("Failed to fetch exam data:", error);
        if (mounted) {
          setPracticeExamOptions([]);
          setMockExamOptions([]);
        }
      } finally {
        if (mounted) {
          setExamDataLoading(false);
        }
      }
    };

    fetchExamOptions();

    return () => {
      mounted = false;
    };
  }, [resolvedCourseId]);

  if (!plan) {
    return <div className="p-6">Subscription not found</div>;
  }

  const selectedPlanValue = String(plan.id);
  const selectedPlanName = String(allFields.planName ?? plan.name);
  const isFreeTrialPlan = selectedPlanName.trim().toLowerCase() === "free trial";

  const fieldEntries = Object.entries(allFields).filter(([key, value]) => {
    const lowerKey = key.toLowerCase();

    if (
      key === "planName" ||
      lowerKey === "plandescription" ||
      lowerKey === "status" ||
      lowerKey === "practiceexams" ||
      lowerKey === "mockexams"
    ) {
      return false;
    }

    if (lowerKey === "createdat" || lowerKey === "updatedat") {
      return false;
    }

    if (key === "__v" || lowerKey === "v") {
      return false;
    }

    if (lowerKey === "durationinmonths") {
      return false;
    }

    if (
      lowerKey.includes("stripe") ||
      lowerKey.includes("price") ||
      lowerKey.includes("currency")
    ) {
      return false;
    }

    return (
      key === "questionOfTheDay" ||
      key === "applicationSupport" ||
      key === "domainAndTask" ||
      typeof value === "boolean"
    );
  });

  const updateField = (key: string, value: unknown) => {
    setAllFields((prev) => ({ ...prev, [key]: value }));
  };

  const toggleSelectedExam = (
    id: string,
    setSelectedIds: (value: string[] | ((prev: string[]) => string[])) => void
  ) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const getSelectedExamLabel = (selectedIds: string[], options: ExamOption[], fallback: string) => {
    if (selectedIds.length === 0) {
      return fallback;
    }

    const selectedNames = options
      .filter((option) => selectedIds.includes(option.id))
      .map((option) => option.name);

    if (selectedNames.length === 0) {
      return `${selectedIds.length} selected`;
    }

    if (selectedNames.length <= 2) {
      return selectedNames.join(", ");
    }

    return `${selectedNames.length} selected`;
  };

  const getSelectedOptions = (selectedIds: string[], options: ExamOption[]): ExamOption[] =>
    selectedIds.map((id) => options.find((option) => option.id === id) ?? { id, name: id });

  const handleSaveChanges = async () => {
    if (!resolvedCourseId) {
      console.error("Cannot update plan without courseId");
      return;
    }

    const payload: UpdatePlanPayload = {
      courseId: resolvedCourseId,
      planId:String(id),
      level: Number(allFields.level ?? 0),
      questionOfTheDay: Boolean(allFields.questionOfTheDay),
      applicationSupport: Boolean(allFields.applicationSupport),
      domainAndTask: Boolean(allFields.domainAndTask),
      flashCards: Boolean(allFields.flashCards),
      digitalStudyMaterial: Boolean(allFields.digitalStudyMaterial),
      expertVideoModule: Boolean(allFields.expertVideoModule),
      practiceExams: selectedPracticeExamIds,
      mockExams: selectedMockExamIds,
      planDescription: String(allFields.planDescription ?? plan.description ?? ""),
      status: String(allFields.status ?? "ACTIVE"),
    };

    try {
      setSaving(true);
      await updatePlan(payload);
      allowNavigationRef.current = true;
      navigate(-1);
    } catch (error) {
      console.error("Failed to update plan:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePlanPrice = async () => {
    if (isFreeTrialPlan) {
      return;
    }

    const trimmedPrice = planPrice.trim();
    const nextAmount = Number(trimmedPrice);

    if (!trimmedPrice || !Number.isFinite(nextAmount) || nextAmount < 0) {
      toast.error("Please enter a valid plan price.");
      return;
    }

    try {
      setPriceSaving(true);
      await updatePlanPrice({
        planId: plan.id,
        newAmount: nextAmount,
      });
      toast.success("Plan price updated successfully.");
    } catch (error ) {
      toast.error(getApiErrorMessage(error, "Failed to update plan price."));
      console.error("Failed to update /admin/plan-prices:", error);
    } finally {
      setPriceSaving(false);
    }
  };

  const handleRequestBackNavigation = () => {
    if (!hasUnsavedChanges) {
      navigate(-1);
      return;
    }

    setPendingNavigationPath(null);
    setPendingBackNavigation(true);
    setLeaveDialogOpen(true);
  };

  const handleStayOnPage = () => {
    setLeaveDialogOpen(false);
    setPendingNavigationPath(null);
    setPendingBackNavigation(false);
  };

  const handleLeaveWithoutSaving = () => {
    allowNavigationRef.current = true;
    setLeaveDialogOpen(false);

    if (pendingNavigationPath) {
      navigate(pendingNavigationPath);
      return;
    }

    if (pendingBackNavigation) {
      navigate(-1);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-7">
        <div className="flex justify-between flex-col lg:flex-row gap-4 items-start lg:items-center">
          <h2 className="text-2xl font-bold">Edit Subscription</h2>

        <div className="flex flex-wrap gap-2 lg:gap-4 w-full lg:w-auto">
          <div className="flex flex-col gap-1 w-full sm:w-auto">
            <Label className="text-xs">Course</Label>
            <CourseSelect
              value={resolvedCourseId}
              onChange={() => undefined}
              autoSelect={false}
              disabled
            />
          </div>

          <div className="flex flex-col gap-1 w-full sm:w-72">
            <Label className="text-xs">Plan</Label>
            <Select value={selectedPlanValue} disabled>
              <SelectTrigger className="text-xs max-w-72 w-full gap-6 py-[14px] text-left bg-[#E9E9E9] border-[#556378] text-[#556378] cursor-not-allowed">
                <SelectValue placeholder="Selected Plan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={selectedPlanValue}>
                  {selectedPlanName}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!isFreeTrialPlan && (
            <div className="flex flex-col gap-1 w-full sm:w-72">
              <Label className="text-xs">Plan Price</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={planPrice}
                  onChange={(event) => setPlanPrice(event.target.value)}
                  placeholder="Enter plan price"
                  className="bg-white"
                />
                <Button
                  type="button"
                  variant="secondary"
                  className="shrink-0"
                  onClick={handleUpdatePlanPrice}
                  disabled={priceSaving}
                >
                  {priceSaving ? "Updating..." : "Update"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h6 className="text-sm font-normal">All Plan Fields</h6>
        <div className="p-4 bg-light-blue rounded-[20px] flex flex-col gap-3">
          <div
            className="flex flex-col lg:flex-row gap-2 items-center"
            style={{ order: getPlanFieldOrder("practiceExams") }}
          >
            <Label className="lg:max-w-[240px] w-full">
              {prettifyKey("practiceExams")}
            </Label>
            <div className="w-full">
              {examDataLoading ? (
                <div className="flex justify-between items-center px-4 py-[16px] bg-white rounded-[99px] outline-none w-full border border-input border-[#e8e8e8] text-paragraph text-sm font-light shadow-none opacity-70">
                  Loading practice questions...
                </div>
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <div
                      role="button"
                      tabIndex={0}
                      className="flex justify-between items-center px-4 py-[16px] bg-white rounded-[99px] outline-none w-full border border-input border-[#e8e8e8] text-paragraph text-sm font-light shadow-none cursor-pointer"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                        }
                      }}
                    >
                      {getSelectedExamLabel(
                        selectedPracticeExamIds,
                        practiceExamOptions,
                        "Select practice questions"
                      )}
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[var(--radix-dropdown-menu-trigger-width)]">
                    {practiceExamOptions.map((exam) => (
                      <DropdownMenuCheckboxItem
                        key={exam.id}
                        checked={selectedPracticeExamIds.includes(exam.id)}
                        onCheckedChange={() =>
                          toggleSelectedExam(exam.id, setSelectedPracticeExamIds)
                        }
                      >
                        {exam.name}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              {selectedPracticeExamIds.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {getSelectedOptions(selectedPracticeExamIds, practiceExamOptions).map((exam) => (
                    <div
                      key={exam.id}
                      className="inline-flex items-center gap-1 rounded-full bg-[#EAF6FF] text-[#0B6FB8] px-3 py-1 text-xs font-medium"
                    >
                      <span>{exam.name}</span>
                      <button
                        type="button"
                        className="rounded-full hover:bg-[#d5ecff] p-0.5"
                        onClick={() =>
                          setSelectedPracticeExamIds((prev) =>
                            prev.filter((itemId) => itemId !== exam.id)
                          )
                        }
                        aria-label={`Remove ${exam.name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div
            className="flex flex-col lg:flex-row gap-2 items-center"
            style={{ order: getPlanFieldOrder("mockExams") }}
          >
            <Label className="lg:max-w-[240px] w-full">
              {prettifyKey("mockExams")}
            </Label>
            <div className="w-full">
              {examDataLoading ? (
                <div className="flex justify-between items-center px-4 py-[16px] bg-white rounded-[99px] outline-none w-full border border-input border-[#e8e8e8] text-paragraph text-sm font-light shadow-none opacity-70">
                  Loading mock exams...
                </div>
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <div
                      role="button"
                      tabIndex={0}
                      className="flex justify-between items-center px-4 py-[16px] bg-white rounded-[99px] outline-none w-full border border-input border-[#e8e8e8] text-paragraph text-sm font-light shadow-none cursor-pointer"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                        }
                      }}
                    >
                      {getSelectedExamLabel(
                        selectedMockExamIds,
                        mockExamOptions,
                        "Select mock exams"
                      )}
                    </div>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[var(--radix-dropdown-menu-trigger-width)]">
                    {mockExamOptions.map((exam) => (
                      <DropdownMenuCheckboxItem
                        key={exam.id}
                        checked={selectedMockExamIds.includes(exam.id)}
                        onCheckedChange={() =>
                          toggleSelectedExam(exam.id, setSelectedMockExamIds)
                        }
                      >
                        {exam.name}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              {selectedMockExamIds.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {getSelectedOptions(selectedMockExamIds, mockExamOptions).map((exam) => (
                    <div
                      key={exam.id}
                      className="inline-flex items-center gap-1 rounded-full bg-[#EAF6FF] text-[#0B6FB8] px-3 py-1 text-xs font-medium"
                    >
                      <span>{exam.name}</span>
                      <button
                        type="button"
                        className="rounded-full hover:bg-[#d5ecff] p-0.5"
                        onClick={() =>
                          setSelectedMockExamIds((prev) =>
                            prev.filter((itemId) => itemId !== exam.id)
                          )
                        }
                        aria-label={`Remove ${exam.name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div
            className="flex flex-col lg:flex-row gap-2 items-center"
            style={{ order: getPlanFieldOrder("planDescription") }}
          >
            <Label className="lg:max-w-[240px] w-full">Plan Description</Label>
            <div className="w-full">
              <RichTextEditor
                value={String(allFields.planDescription ?? "")}
                onChange={(content) => updateField("planDescription", content)}
                height={260}
              />
            </div>
          </div>

          <div
            className="flex flex-col lg:flex-row gap-2 items-center"
            style={{ order: getPlanFieldOrder("status") }}
          >
            <Label className="lg:max-w-[240px] w-full">Status</Label>
            <div className="w-full">
              <Select
                value={String(allFields.status ?? "ACTIVE")}
                onValueChange={(value) => updateField("status", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                  <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {fieldEntries.map(([key, value]) => (
            <div
              key={key}
              className="flex flex-col lg:flex-row gap-2 items-center"
              style={{ order: getPlanFieldOrder(key) }}
            >
              <Label className="lg:max-w-[240px] w-full">{prettifyKey(key)}</Label>
              <div className="w-full">
                {typeof value === "boolean" ? (
                  <Select
                    value={value ? "true" : "false"}
                    onValueChange={(v) => updateField(key, v === "true")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">True</SelectItem>
                      <SelectItem value="false">False</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    type="number"
                    value={typeof value === "number" && Number.isFinite(value) ? value : 0}
                    onChange={(e) => updateField(key, Number(e.target.value))}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pt-2 max-w-xl ml-auto w-full ">
        <Button variant="outline" onClick={handleRequestBackNavigation} disabled={saving}>
          Cancel
        </Button>

        <Button type="button" className="w-full" onClick={handleSaveChanges} disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </div>

    <AlertDialog open={leaveDialogOpen} onOpenChange={(open) => {
      if (!open) {
        handleStayOnPage();
      }
    }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
          <AlertDialogDescription>
            You have unsaved changes on this subscription plan. If you leave now,
            your updates will be lost.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleStayOnPage}>
            Stay
          </AlertDialogCancel>
          <AlertDialogAction onClick={handleLeaveWithoutSaving}>
            Leave Without Saving
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
};

export default EditSubscriptionPage;
