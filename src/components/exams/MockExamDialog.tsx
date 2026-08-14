"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import MockExam from "@/assets/mock-exam.png";
import { BinMinusIn } from "iconoir-react";
import { toast } from "sonner";
import API from "@/services/api";
import TimeInput from "../reusableComponents/TimeInput";
import RichTextEditor from "../reusableComponents/RichTextEditor";
import { FileItem } from "./examsPage.data";

type MockExamDialogProps = {
  open: boolean;
  onOpenChange: (mockOpen: boolean) => void;
  data?: FileItem | null;
  nextOrder?: number;
  domainOptions?: string[];
  domainOptionsLoading?: boolean;
  courseId?: string;
  onSaved?: () => void;
};

type DomainItem = {
  id: string;
  percentage: string;
  domain: string;
};

type DomainSection = {
  id: string;
  items: DomainItem[];
};

type RemarkItem = {
  id: string;
  start: string;
  end: string;
  remarks: string;
};

const emptyDomainItem = (): DomainItem => ({
  id: crypto.randomUUID(),
  percentage: "",
  domain: "",
});

const defaultDomainSections = (): DomainSection[] => [
  {
    id: "domain-1",
    items: [emptyDomainItem()],
  },
];

const defaultRemarks = (): RemarkItem[] => [
  {
    id: crypto.randomUUID(),
    start: "",
    end: "",
    remarks: "",
  },
];

const hasRichTextContent = (value: string): boolean =>
  value.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim().length > 0;

const toNonNegativeInput = (value: string): string => {
  const clean = value.trim();
  if (!clean) return "";

  if (clean.startsWith("-")) {
    return "0";
  }

  const asNumber = Number(clean);
  if (Number.isNaN(asNumber)) {
    return "";
  }

  return String(Math.max(0, asNumber));
};

const preventNegativeNumberInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (e.key === "-" || e.key === "+" || e.key.toLowerCase() === "e") {
    e.preventDefault();
  }
};

const toMinutes = (value: string): string => {
  const clean = value.trim();
  if (!clean) return "";

  if (clean.includes(":")) {
    const [hhRaw, mmRaw] = clean.split(":");
    const hh = Number(hhRaw);
    const mm = Number(mmRaw);
    if (Number.isNaN(hh) || Number.isNaN(mm)) {
      return "";
    }

    return String(hh * 60 + mm);
  }

  const asNumber = Number(clean);
  if (Number.isNaN(asNumber)) {
    return "";
  }

  return String(asNumber);
};

const MockExamDialog = ({
  open,
  onOpenChange,
  data,
  nextOrder = 1,
  domainOptions = [],
  domainOptionsLoading = false,
  courseId = "",
  onSaved,
}: MockExamDialogProps) => {
  const isEdit = Boolean(data);
  const hasDomainOptions = domainOptions.length > 0;
  const [order, setOrder] = useState("");
  const [examName, setExamName] = useState("");
  const [price, setPrice] = useState("");
  const [numberOfQuestions, setNumberOfQuestions] = useState("");
  const [time, setTime] = useState("");
  const [isRandom, setIsRandom] = useState<"yes" | "no">("yes");
  const [passingPercentage, setPassingPercentage] = useState("");
  const [instructions, setInstructions] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remarks, setRemarks] = useState<RemarkItem[]>(defaultRemarks);
  const [domainSections, setDomainSections] =
    useState<DomainSection[]>(defaultDomainSections);
  const domainTotal = domainSections
    .flatMap((section) => section.items)
    .reduce((sum, item) => {
      const percentage = Number(item.percentage);
      return sum + (Number.isNaN(percentage) ? 0 : percentage);
    }, 0);

  const resetForm = useCallback(() => {
    setOrder(String(nextOrder > 0 ? nextOrder : 1));
    setExamName("");
    setPrice("");
    setNumberOfQuestions("");
    setTime("");
    setIsRandom("yes");
    setPassingPercentage("");
    setInstructions("");
    setError(null);
    setRemarks(defaultRemarks());
    setDomainSections(defaultDomainSections());
  }, [nextOrder]);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (!isEdit || !data) {
      resetForm();
      return;
    }

    setOrder(data.order ? String(data.order) : "");
    setExamName(data.name ?? "");
    setPrice(data.price !== undefined ? String(data.price) : "");
    setNumberOfQuestions(
      String(data.numberOfQuestions ?? data.totalQuestions ?? "")
    );
    setTime(data.timeInMin || data.duration || "");
    setIsRandom(data.isRandom === false ? "no" : "yes");
    setPassingPercentage(
      data.passingPercentage !== undefined ? String(data.passingPercentage) : ""
    );
    setInstructions(data.instructions ?? "");
    setError(null);

    const mappedSyllabus =
      data.syllabus && data.syllabus.length > 0
        ? [
            {
              id: "domain-1",
              items: data.syllabus.map((item) => ({
                id: crypto.randomUUID(),
                domain: item.domain ?? "",
                percentage: String(item.percentage ?? ""),
              })),
            },
          ]
        : defaultDomainSections();
    setDomainSections(mappedSyllabus);

    const mappedRemarks =
      data.remarks && data.remarks.length > 0
        ? data.remarks.map((item) => ({
            id: crypto.randomUUID(),
            start: String(item.start ?? ""),
            end: String(item.end ?? ""),
            remarks: item.remarks ?? "",
          }))
        : defaultRemarks();
    setRemarks(mappedRemarks);
  }, [open, isEdit, data, nextOrder, resetForm]);

  const addDomainItem = (sectionId: string) => {
    setDomainSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              items: [...section.items, emptyDomainItem()],
            }
          : section
      )
    );
  };

  const removeDomainItem = (sectionId: string, itemId: string) => {
    setDomainSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              items: section.items.filter((item) => item.id !== itemId),
            }
          : section
      )
    );
  };

  const updateDomainItem = (
    sectionId: string,
    itemId: string,
    field: "percentage" | "domain",
    value: string
  ) => {
    setDomainSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              items: section.items.map((item) =>
                item.id === itemId ? { ...item, [field]: value } : item
              ),
            }
          : section
      )
    );
  };

  const updateRemark = (
    id: string,
    field: "start" | "end" | "remarks",
    value: string
  ) => {
    setRemarks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const addRemark = () => {
    setRemarks((prev) => [
      ...prev,
      { id: crypto.randomUUID(), start: "", end: "", remarks: "" },
    ]);
  };

  const validate = () => {
    if (!courseId) return "Please select a course.";
    if (!examName.trim()) return "Please enter exam name.";
    if (!price.trim()) return "Please enter price.";
    if (Number.isNaN(Number(price)) || Number(price) < 0) {
      return "Price must be a valid non-negative number.";
    }
    if (!numberOfQuestions.trim()) return "Please enter number of questions.";
    if (Number.isNaN(Number(numberOfQuestions)) || Number(numberOfQuestions) <= 0) {
      return "Number of questions must be a valid number.";
    }
    const timeInMin = toMinutes(time);
    if (!timeInMin || Number(timeInMin) <= 0) {
      return "Please enter valid time.";
    }
    if (!passingPercentage.trim()) return "Please enter passing percentage.";
    if (
      Number.isNaN(Number(passingPercentage)) ||
      Number(passingPercentage) < 0 ||
      Number(passingPercentage) > 100
    ) {
      return "Passing percentage must be between 0 and 100.";
    }

    const syllabus = domainSections.flatMap((section) => section.items);
    if (!syllabus.length) return "Please add at least one domain.";

    for (const item of syllabus) {
      if (!item.domain.trim()) return "Please select or enter a domain value";
      if (!item.percentage.trim()) return "Please enter syllabus percentage.";
      if (
        Number.isNaN(Number(item.percentage)) ||
        Number(item.percentage) < 0 ||
        Number(item.percentage) > 100
      ) {
        return "Syllabus percentage must be between 0 and 100.";
      }
    }

    const syllabusTotal = syllabus.reduce(
      (sum, item) => sum + Number(item.percentage),
      0
    );
    const roundedSyllabusTotal = Math.round(syllabusTotal * 100) / 100;

    if (roundedSyllabusTotal > 100) {
      return "Total domain percentage cannot exceed 100%.";
    }

    if (Math.abs(roundedSyllabusTotal - 100) > 0.0001) {
      return "Total domain percentage must be exactly 100%.";
    }

    if (!remarks.length) {
      return "Please add at least one remark range.";
    }

    const normalizedRemarks = remarks
      .map((remark) => ({
        start: Number(remark.start),
        end: Number(remark.end),
        remarkText: remark.remarks.trim(),
      }))
      .sort((a, b) => a.start - b.start);

    for (const remark of normalizedRemarks) {
      if (!remark.remarkText) return "Please enter all remarks.";
      if (Number.isNaN(remark.start) || Number.isNaN(remark.end)) {
        return "Please enter valid percentage ranges in remarks.";
      }
      if (remark.start < 0 || remark.end < 0 || remark.start > 100 || remark.end > 100) {
        return "Remark percentage ranges must be between 0 and 100.";
      }
      if (remark.end <= remark.start) {
        return "Each remark range must have End % greater than Start %.";
      }
    }

    if (normalizedRemarks[0].start !== 0) {
      return "Remark ranges must start from 0%.";
    }

    for (let index = 1; index < normalizedRemarks.length; index += 1) {
      const previous = normalizedRemarks[index - 1];
      const current = normalizedRemarks[index];

      if (current.start !== previous.end) {
        return "Remark ranges must be continuous without gaps or overlaps.";
      }
    }

    const lastRemark = normalizedRemarks[normalizedRemarks.length - 1];
    if (lastRemark.end !== 100) {
      return "Remark ranges must end at 100%.";
    }

    if (!hasRichTextContent(instructions)) {
      return "Please enter instructions.";
    }

    return null;
  };

  const handleSave = async () => {
    setError(null);

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      toast.error(validationError);
      return;
    }

    const timeInMin = toMinutes(time);
    const syllabus = domainSections.flatMap((section) =>
      section.items.map((item) => ({
        domain: item.domain.trim(),
        percentage: Number(item.percentage),
      }))
    );
    const payloadPrice = Number(price);
    const remarksPayload = remarks.map((item) => ({
      start: Number(item.start),
      end: Number(item.end),
      remarks: item.remarks.trim(),
    }));

    const payload = {
      courseId,
      name: examName.trim(),
      numberOfQuestions: Number(numberOfQuestions),
      timeInMin,
      price: payloadPrice,
      isRandom: isRandom === "yes",
      passingPercentage: Number(passingPercentage),
      syllabus,
      remarks: remarksPayload,
      instructions,
      status: "ACTIVE",
      ...(!isEdit && order.trim() ? { order: Number(order) || 0 } : {}),
    };

    if (isEdit && !data?.id) {
      const missingIdError = "Mock exam id is missing for update.";
      setError(missingIdError);
      toast.error(missingIdError);
      return;
    }

    try {
      setIsSaving(true);

      if (isEdit && data?.id) {
        await API.put(`/admin/mock-exam?id=${courseId}`, {
          mockExamId: data.id,
          ...payload,
        });
        toast.success("Mock exam updated successfully.");
      } else {
        await API.post("/admin/mock-exam", payload);
        toast.success("Mock exam created successfully.");
      }

      onSaved?.();
      onOpenChange(false);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to create mock exam.";
      setError(message);
      toast.error(message);
      console.error("Failed to create /admin/mock-exam:", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl gap-7"
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className="gap-3">
          <img
            src={MockExam}
            alt="Mock Exam"
            className="max-w-[80px] md:max-w-[100px] m-auto"
          />
          <DialogTitle className="m-0 text-center text-black font-bold text-2xl md:text-3xl leading-[32px] md:leading-[46px]">
            {isEdit ? "Edit Mock Exam" : "Create a New Mock Exam"}
          </DialogTitle>
          {/* <DialogDescription className="text-Black text-xl font-bold text-center !mt-[-10px]">
            (Project Management Professional)
          </DialogDescription> */}
        </DialogHeader>

        <div className="space-y-4">
          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="space-y-1 flex flex-col lg:flex-row items-end lg:items-center gap-4 w-full">
            <Input
              type="text"
              placeholder="Order#"
              className="lg:max-w-36"
              value={order}
              readOnly
              disabled
            />
            <Input
              type="text"
              placeholder="Enter Name"
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
            />
          </div>

          <div className="space-y-1 w-full">
            <Input
              type="number"
              placeholder="Price"
              value={price}
              min={0}
              onKeyDown={preventNegativeNumberInput}
              onChange={(e) => setPrice(toNonNegativeInput(e.target.value))}
            />
          </div>

          <div className="space-y-1 flex flex-col lg:flex-row items-end lg:items-center gap-4 w-full">
            <Input
              type="number"
              placeholder="Number of Questions"
              value={numberOfQuestions}
              min={0}
              onKeyDown={preventNegativeNumberInput}
              onChange={(e) => setNumberOfQuestions(toNonNegativeInput(e.target.value))}
            />
            <TimeInput value={time} onChange={setTime} />
          </div>

          <div className="flex flex-col lg:flex-row items-end lg:items-center gap-4 w-full">
            <div className="space-y-1 w-full">
              <Label className="text-paragraph">Random Questions</Label>
              <Select
                value={isRandom}
                onValueChange={(value) =>
                  setIsRandom(value === "no" ? "no" : "yes")
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Yes/No" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {domainSections.map((section) => (
            <div key={section.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between mb-1">
                <Label className="text-paragraph">Set Domain</Label>
                <span
                  className={`text-xs font-medium ${
                    domainTotal > 100
                      ? "text-red-500"
                      : Math.abs(domainTotal - 100) < 0.0001
                      ? "text-green-600"
                      : "text-paragraph"
                  }`}
                >
                  Total: {domainTotal}%
                </span>
              </div>
              {section.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col lg:flex-row items-end lg:items-center gap-1 w-full"
                >
                  <Select
                    value={item.domain}
                    onValueChange={(val) =>
                      updateDomainItem(section.id, item.id, "domain", val)
                    }
                    disabled={domainOptionsLoading || !hasDomainOptions}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Domain" />
                    </SelectTrigger>
                    <SelectContent>
                      {domainOptionsLoading ? (
                        <SelectItem value="loading-domains" disabled>
                          Loading domains...
                        </SelectItem>
                      ) : hasDomainOptions ? (
                        domainOptions.map((domain) => (
                          <SelectItem key={domain} value={domain}>
                            {domain}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-domains" disabled>
                          No domains found
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>

                  <Input
                    type="number"
                    placeholder="30%"
                    value={item.percentage}
                    min={0}
                    max={100}
                    onKeyDown={preventNegativeNumberInput}
                    onChange={(e) =>
                      updateDomainItem(
                        section.id,
                        item.id,
                        "percentage",
                        toNonNegativeInput(e.target.value)
                      )
                    }
                    className="flex-1 min-w-36"
                  />
                  {section.items.length > 1 && (
                    <Button
                      onClick={() => removeDomainItem(section.id, item.id)}
                      className="!bg-[#f50927] rounded-md text-white !p-[7.5px] !text-xs"
                    >
                      <BinMinusIn className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              ))}

              <div className="flex justify-end mt-2">
                <button
                  type="button"
                  onClick={() => addDomainItem(section.id)}
                  className="text-primary_blue underline text-sm"
                >
                  + Add New
                </button>
              </div>
            </div>
          ))}

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">Overall Passing Score</Label>
            <Input
              type="number"
              placeholder="Overall Passing Score"
              value={passingPercentage}
              min={0}
              max={100}
              onKeyDown={preventNegativeNumberInput}
              onChange={(e) => setPassingPercentage(toNonNegativeInput(e.target.value))}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-paragraph">Select Percentage</Label>
              {remarks.map((item) => (
                <div key={item.id} className="flex flex-row items-center gap-1 w-full">
                  <div className="space-y-1 w-full">
                    <Input
                      type="number"
                      placeholder="%"
                      value={item.start}
                      min={0}
                      max={100}
                      onKeyDown={preventNegativeNumberInput}
                      onChange={(e) =>
                        updateRemark(item.id, "start", toNonNegativeInput(e.target.value))
                      }
                    />
                  </div>
                  <p className="text-[#556378]/80">&lt;</p>
                  <div className="space-y-1 w-full">
                    <Input
                      type="number"
                      placeholder="%"
                      value={item.end}
                      min={0}
                      max={100}
                      onKeyDown={preventNegativeNumberInput}
                      onChange={(e) =>
                        updateRemark(item.id, "end", toNonNegativeInput(e.target.value))
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <Label className="text-paragraph">Enter Remarks</Label>
              <div className="flex flex-col items-center gap-1 w-full">
                {remarks.map((item) => (
                  <Input
                    key={item.id}
                    type="text"
                    placeholder="Enter remark"
                    value={item.remarks}
                    onChange={(e) => updateRemark(item.id, "remarks", e.target.value)}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addRemark}
              className="text-primary_blue underline text-sm"
            >
              + Add New
            </button>
          </div>

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">Instructions</Label>
            <RichTextEditor value={instructions} onChange={setInstructions} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_2fr] gap-2 pt-4">
            <DialogClose asChild>
              <Button variant="outline" disabled={isSaving}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="button" onClick={handleSave} disabled={isSaving}>
              {isSaving ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default MockExamDialog;
