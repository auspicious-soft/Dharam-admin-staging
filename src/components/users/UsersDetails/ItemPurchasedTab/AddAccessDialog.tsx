import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import EditAccessIcon from "@/assets/edit-access.png";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ItemPurchased } from "./ItemPurchased.types";
import DateInput from "@/components/reusableComponents/DateInput";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import API from "@/services/api";
import { fetchCourses } from "@/components/Courses/coursesApi";
import { CourseType } from "@/components/Courses/courseType";
import { toast } from "sonner";
import { X } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  file: ItemPurchased | null;
  mode: "create" | "edit";
  userId?: string;
  onSuccess?: () => void;
};

type AccessTypeOption = {
  id: string;
  name: string;
  price: string;
};

type FormErrors = {
  course: string;
  category: string;
  type: string;
  startDate: string;
  endDate: string;
};

const EMPTY_ERRORS: FormErrors = {
  course: "",
  category: "",
  type: "",
  startDate: "",
  endDate: "",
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

const pickId = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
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

const pickNumberDeep = (...values: unknown[]): number | null => {
  const direct = pickNumber(...values);
  if (direct !== null) {
    return direct;
  }

  for (const value of values) {
    if (!isRecord(value)) {
      continue;
    }

    const nested = pickNumber(
      value.amount,
      value.value,
      value.price,
      value.unit_amount,
      value.unitAmount,
      value.mrp,
    );

    if (nested !== null) {
      // Stripe-style unit_amount is often in cents.
      if ((value.unit_amount ?? value.unitAmount) && nested > 1000) {
        return nested / 100;
      }
      return nested;
    }
  }

  return null;
};

const extractOptions = (responseData: unknown, category: string): unknown[] => {
  if (Array.isArray(responseData)) {
    return responseData;
  }

  if (!isRecord(responseData)) {
    return [];
  }

  const rootData = responseData.data;
  const rootPlans = responseData.plans;
  const rootTypes = responseData.types;

  if (category === "COURSE") {
    if (isRecord(rootData) && Array.isArray(rootData.plans)) {
      return rootData.plans;
    }
    if (Array.isArray(rootPlans)) {
      return rootPlans;
    }
  } else {
    if (isRecord(rootData) && Array.isArray(rootData.data)) {
      return rootData.data;
    }
    if (Array.isArray(responseData.data)) {
      return responseData.data;
    }
    if (isRecord(rootData) && Array.isArray(rootData.types)) {
      return rootData.types;
    }
    if (Array.isArray(rootTypes)) {
      return rootTypes;
    }
  }

  if (isRecord(responseData.data)) {
    const dataContainer = responseData.data;
    if (Array.isArray(dataContainer.plans)) return dataContainer.plans;
    if (Array.isArray(dataContainer.data)) return dataContainer.data;
    if (Array.isArray(dataContainer.types)) return dataContainer.types;
  }

  return [];
};

const mapAccessTypeOption = (
  item: unknown,
  index: number,
): AccessTypeOption | null => {
  if (typeof item === "string" && item.trim()) {
    return {
      id: item.trim(),
      name: toTitleCase(item.trim()),
      price: "",
    };
  }

  if (!isRecord(item)) {
    return null;
  }

  const id = pickId(
    item._id,
    item.id,
    item.planId,
    item.productId,
    item.purchasedProduct,
    item.value,
  );
  if (!id) {
    return null;
  }

  const status = pickString(item.status)?.toUpperCase() ?? "";
  if (status === "INACTIVE") {
    return null;
  }

  const name =
    pickString(
      item.planName,
      item.productName,
      item.name,
      item.title,
      item.typeName,
      item.label,
    ) ?? `Type ${index + 1}`;
  const amount = pickNumberDeep(
    item.purchaseAmount,
    item.amount,
    item.price,
    item.planPrice,
    item.totalPrice,
    item.offerPrice,
    item.monthlyPrice,
    item.quarterlyPrice,
    item.monthly,
    item.quarterly,
    item.oneMonthPrice,
    item.threeMonthPrice,
    item.priceDetails,
    item.stripePrice,
  );

  return {
    id,
    name,
    price: amount !== null ? amount.toFixed(2) : "",
  };
};

const toTitleCase = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const toCategoryValue = (value: string): string => {
  const normalized = value.trim().toLowerCase().replace(/\s+/g, "_");
  const map: Record<string, string> = {
    lessons: "LESSONS",
    domain_task: "DOMAIN_TASK",
    practice_test: "PRACTICE_TEST",
    mock_exam: "MOCK_EXAM",
    exam_strategy: "EXAM_STRATEGY",
    application_support: "APPLICATION_SUPPORT",
    flash_cards: "FLASH_CARDS",
    course: "COURSE",
  };

  return map[normalized] ?? "COURSE";
};

const AddAccessDialog = ({
  open,
  onOpenChange,
  file,
  mode,
  userId,
  onSuccess,
}: Props) => {
  const isEditMode = mode === "edit";
  const todayDate = useMemo(() => getTodayDate(), []);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [courses, setCourses] = useState<CourseType[]>([]);
  const [isCoursesLoading, setIsCoursesLoading] = useState(false);
  const [typeOptions, setTypeOptions] = useState<AccessTypeOption[]>([]);
  const [isTypeOptionsLoading, setIsTypeOptionsLoading] = useState(false);
  const [category, setCategory] = useState("");
  const [subscriptionType, setSubscriptionType] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({ ...EMPTY_ERRORS });
  const minEndDate = startDate || (isEditMode ? undefined : todayDate);

  const typeLabel = useMemo(() => {
    if (!category) {
      return "Subscription Type";
    }
    if (category === "COURSE") {
      return "Subscription Type";
    }
    return `${toTitleCase(category)} Type`;
  }, [category]);

  useEffect(() => {
    if (!open || isEditMode) {
      return;
    }

    let mounted = true;

    const loadCourses = async () => {
      try {
        setIsCoursesLoading(true);
        const data = await fetchCourses();
        const sortedCourses = data.sort((a, b) => a.order - b.order);
        if (mounted) {
          setCourses(sortedCourses);
        }
      } catch (error) {
        console.error("Failed to load courses:", error);
        if (mounted) {
          setCourses([]);
        }
      } finally {
        if (mounted) {
          setIsCoursesLoading(false);
        }
      }
    };

    loadCourses();

    return () => {
      mounted = false;
    };
  }, [open, isEditMode]);

  useEffect(() => {
    if (!open) return;

    if (mode === "create") {
      setSelectedCourseId("");
      setTypeOptions([]);
      setCategory("");
      setSubscriptionType("");
      setStartDate("");
      setEndDate("");
      setErrors({ ...EMPTY_ERRORS });
    }

    if (mode === "edit" && file) {
      setSelectedCourseId("");
      setTypeOptions([]);
      setCategory(toCategoryValue(file.purchaseType));
      setSubscriptionType("");
      setStartDate(formatDate(file.purchaseDate));
      setEndDate(formatDate(file.endDate));
      setErrors({ ...EMPTY_ERRORS });
    }
  }, [open, mode, file]);

  useEffect(() => {
    if (!selectedCourseId || !category || !open) {
      setTypeOptions([]);
      setSubscriptionType("");
      return;
    }

    let mounted = true;

    const loadTypeOptions = async () => {
      try {
        setIsTypeOptionsLoading(true);

        const response = await API.get("/admin/user-add-access", {
          params: {
            courseId: selectedCourseId,
            type: category,
          },
        });

        const rawItems = extractOptions(response.data as unknown, category);
        const uniqueOptions = new Map<string, AccessTypeOption>();

        rawItems.forEach((rawItem, index) => {
          const mapped = mapAccessTypeOption(rawItem, index);
          if (mapped && !uniqueOptions.has(mapped.id)) {
            uniqueOptions.set(mapped.id, mapped);
          }
        });

        const resolvedOptions = Array.from(uniqueOptions.values());

        if (!mounted) {
          return;
        }

        setTypeOptions(resolvedOptions);
        setSubscriptionType((currentTypeId) =>
          resolvedOptions.some((option) => option.id === currentTypeId)
            ? currentTypeId
            : "",
        );
      } catch (error) {
        console.error("Failed to fetch /admin/user-add-access options:", error);
        if (mounted) {
          setTypeOptions([]);
          setSubscriptionType("");
        }
      } finally {
        if (mounted) {
          setIsTypeOptionsLoading(false);
        }
      }
    };

    loadTypeOptions();

    return () => {
      mounted = false;
    };
  }, [selectedCourseId, category, open]);

  const handleSubmit = async () => {
    if (isEditMode) {
      if (!file?.purchaseId) {
        toast.error("Purchase ID is missing.");
        return;
      }

      const dateErrors = {
        ...EMPTY_ERRORS,
        startDate: !startDate ? "Please select start date" : "",
        endDate: !endDate ? "Please select end date" : "",
      };

      if (dateErrors.startDate || dateErrors.endDate) {
        setErrors(dateErrors);
        toast.error("Please select start and end date.");
        return;
      }

      try {
        setIsSubmitting(true);
        await API.put("/admin/user-add-access", {
          startDate,
          endDate,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          id: file.purchaseId,
        });

        toast.success("Access updated successfully.");
        onOpenChange(false);
        onSuccess?.();
      } catch (error) {
        toast.error("Failed to update access.");
        console.error("Failed to update /admin/user-add-access:", error);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!userId) {
      toast.error("User ID is missing.");
      return;
    }

    const newErrors = { ...EMPTY_ERRORS };

    if (!selectedCourseId) {
      newErrors.course = "Please select a course first";
    }

    if (!category) {
      newErrors.category = "Please select a category";
    }

    const selectedSubtypeOptions = subscriptionType
      ? typeOptions.filter((plan) => plan.id === subscriptionType)
      : typeOptions;
    const selectedSubtype = selectedSubtypeOptions.map((plan) => plan.id);
    const selectedSubtypePrices = selectedSubtypeOptions.map((plan) =>
      Number(plan.price),
    );
    const amount = selectedSubtypePrices.reduce(
      (total, optionPrice) => total + optionPrice,
      0,
    );

    if (category && isTypeOptionsLoading) {
      newErrors.type = "Please wait for types to load";
    } else if (category && selectedSubtype.length === 0) {
      newErrors.type = "No type available";
    } else if (
      selectedSubtypePrices.some((optionPrice) => !Number.isFinite(optionPrice))
    ) {
      newErrors.type = "Selected type has no valid price";
    }

    if (!startDate) {
      newErrors.startDate = "Please select start date";
    }

    if (!endDate) {
      newErrors.endDate = "Please select end date";
    }

    setErrors(newErrors);

    if (
      newErrors.course ||
      newErrors.category ||
      newErrors.type ||
      newErrors.startDate ||
      newErrors.endDate
    ) {
      if (newErrors.type === "Selected type has no valid price") {
        toast.error("Please enter a valid price.");
      }
      return;
    }

    if (!Number.isFinite(amount)) {
      toast.error("Please enter a valid price.");
      return;
    }

    try {
      setIsSubmitting(true);

      await API.post("/admin/user-add-access", {
        courseId: selectedCourseId,
        type: category,
        purchasedProduct: selectedSubtype,
        startDate,
        endDate,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        userId,
        ...(category === "COURSE" ? { planId: selectedSubtype } : {}),
        amount,
      });

      toast.success("Access added successfully.");
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast.error("Failed to add access.");
      console.error("Failed to create /admin/user-add-access:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl"
        onCloseClick={() => onOpenChange(false)}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className="gap-4">
          <img
            src={EditAccessIcon}
            alt="Add Certificate"
            className="max-w-[80px] md:max-w-[100px] m-auto"
          />
          <DialogTitle className="text-center text-2xl lg:text-3xl font-bold">
            {mode === "create" ? "Add Access" : "Edit Access"}
          </DialogTitle>
          <VisuallyHidden>
            <DialogDescription></DialogDescription>
          </VisuallyHidden>
        </DialogHeader>

        <div className="space-y-4">
          {!isEditMode && (
            <>
              <div className="space-y-1">
                <Label>
                  Select Course <span className="text-red-500">*</span>
                </Label>

                <Select
                  value={selectedCourseId}
                  onValueChange={(value) => {
                    setSelectedCourseId(value);
                    setSubscriptionType("");
                    setTypeOptions([]);

                    setErrors((prev) => ({
                      ...prev,
                      course: "",
                    }));
                  }}
                  disabled={isCoursesLoading}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        isCoursesLoading
                          ? "Loading courses..."
                          : "Select course"
                      }
                    />
                  </SelectTrigger>

                  <SelectContent>
                    {courses.map((course) => (
                      <SelectItem key={course._id} value={course._id}>
                        {course.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {errors.course && (
                  <p className="text-sm text-red-500">{errors.course}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label>
                  Category <span className="text-red-500">*</span>
                </Label>

                <Select
                  value={category}
                  disabled={!selectedCourseId}
                  onValueChange={(value) => {
                    setCategory(value);
                    setSubscriptionType("");
                    setTypeOptions([]);

                    setErrors((prev) => ({
                      ...prev,
                      category: "",
                    }));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        !selectedCourseId
                          ? "Select course first"
                          : "Select category"
                      }
                    />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="LESSONS">Lessons</SelectItem>
                    <SelectItem value="DOMAIN_TASK">Domain Task</SelectItem>
                    <SelectItem value="PRACTICE_TEST">Practice Test</SelectItem>
                    <SelectItem value="MOCK_EXAM">Mock Exam</SelectItem>
                    <SelectItem value="EXAM_STRATEGY">Exam Strategy</SelectItem>
                    <SelectItem value="APPLICATION_SUPPORT">
                      Application Support
                    </SelectItem>
                    <SelectItem value="FLASH_CARDS">Flash Cards</SelectItem>
                    <SelectItem value="COURSE">Plan</SelectItem>
                  </SelectContent>
                </Select>

                {errors.category && (
                  <p className="text-sm text-red-500">{errors.category}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label>{typeLabel}</Label>

                <Select
                  value={subscriptionType}
                  onValueChange={(value) => {
                    setSubscriptionType(value);

                    setErrors((prev) => ({
                      ...prev,
                      type: "",
                    }));
                  }}
                  disabled={
                    !selectedCourseId || !category || isTypeOptionsLoading
                  }
                >
                  <div className="relative">
                    <SelectTrigger className={subscriptionType ? "pr-16" : undefined}>
                      <SelectValue
                        placeholder={
                          !selectedCourseId
                            ? "Select course first"
                            : !category
                              ? "Select category first"
                              : isTypeOptionsLoading
                                ? "Loading types..."
                                : typeOptions.length === 0
                                  ? "No content available"
                                  : "Select type or leave blank for all"
                        }
                      />
                    </SelectTrigger>
                    {subscriptionType && (
                      <button
                        type="button"
                        className="absolute right-9 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-paragraph transition-colors hover:bg-gray-100 hover:text-black focus:outline-none focus:ring-2 focus:ring-primary_blue"
                        aria-label="Clear selected type"
                        onClick={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          setSubscriptionType("");
                          setErrors((prev) => ({
                            ...prev,
                            type: "",
                          }));
                        }}
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <SelectContent>
                    {typeOptions.length > 0 ? (
                      typeOptions.map((plan) => (
                        <SelectItem key={plan.id} value={plan.id}>
                          {plan.name}
                        </SelectItem>
                      ))
                    ) : (
                      <div className="px-2 py-2 text-sm text-muted-foreground">
                        No content available
                      </div>
                    )}
                  </SelectContent>
                </Select>

                {errors.type && (
                  <p className="text-sm text-red-500">{errors.type}</p>
                )}
              </div>
            </>
          )}

          {isEditMode && file && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <Label>Purchase Type</Label>
                <Input value={file.purchaseType} disabled />
              </div>

              <div className="space-y-1">
                <Label>Course Name</Label>
                <Input value={file.courseName} disabled />
              </div>

              <div className="space-y-1">
                <Label>Plan Name</Label>
                <Input value={file.planName} disabled />
              </div>

              <div className="space-y-1">
                <Label>Mode</Label>
                <Input value={file.mode} disabled />
              </div>

              <div className="space-y-1 md:col-span-2">
                <Label>Item Purchased</Label>
                <Input value={file.purchasedItem} disabled />
              </div>

              <div className="space-y-1">
                <Label>Type</Label>
                <Input value={file.itemType} disabled />
              </div>

              <div className="space-y-1">
                <Label>Amount</Label>
                <Input value={file.amount} disabled />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>
                {isEditMode ? "Purchase Date" : "Start Date"}{" "}
                <span className="text-red-500">*</span>
              </Label>
              <DateInput
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setErrors((prev) => ({ ...prev, startDate: "" }));
                }}
                min={isEditMode ? undefined : todayDate}
              />
              {errors.startDate && (
                <p className="text-sm text-red-500">{errors.startDate}</p>
              )}
            </div>

            <div className="space-y-1">
              <Label>
                End Date <span className="text-red-500">*</span>
              </Label>
              <DateInput
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setErrors((prev) => ({ ...prev, endDate: "" }));
                }}
                min={minEndDate}
              />
              {errors.endDate && (
                <p className="text-sm text-red-500">{errors.endDate}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-4">
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>

            <Button
              className="w-full"
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Saving..."
                : mode === "create"
                  ? "Create Order"
                  : "Save Changes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddAccessDialog;

const formatDate = (date: string) => {
  if (!date || !date.includes("/")) {
    return "";
  }
  const [month, day, year] = date.split("/");
  if (!month || !day || !year) {
    return "";
  }
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
};

const getTodayDate = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};
