"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import AddCertificateIcon from "@/assets/add-certificate.png";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import FileUploadInput from "@/components/reusableComponents/FileUploadInput";
import API from "@/services/api";
import { toast } from "sonner";
import { ItemPurchased as TemplateItem } from "./templates.type";

type TemplatesDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "edit";
  selectedTemplate?: TemplateItem | null;
  onSaved?: () => void;
};

type CourseOption = {
  id: string;
  name: string;
};

type MockExamOption = {
  id: string;
  name: string;
};

type VariableRow = {
  key: string;
  label: string;
  value: string;
};

const DEFAULT_VARIABLES: VariableRow[] = [
  { key: "var1", label: "", value: "" },
  { key: "var2", label: "", value: "" },
  { key: "var3", label: "", value: "" },
];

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

const extractCourses = (responseData: unknown): CourseOption[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  const list = Array.isArray(responseData.data)
    ? responseData.data
    : isRecord(responseData.data) && Array.isArray(responseData.data.data)
      ? responseData.data.data
      : [];

  return list
    .map((item, index) => {
      if (!isRecord(item)) {
        return null;
      }

      const id = pickString(item._id, item.id) ?? `course-${index}`;
      const name = pickString(item.name, item.courseName, item.title);
      if (!name) {
        return null;
      }

      return { id, name };
    })
    .filter((item): item is CourseOption => item !== null);
};

const extractMockExamOptions = (responseData: unknown): MockExamOption[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  const list = Array.isArray(responseData.data)
    ? responseData.data
    : isRecord(responseData.data) && Array.isArray(responseData.data.data)
      ? responseData.data.data
      : [];

  return list
    .map((item, index) => {
      if (!isRecord(item)) {
        return null;
      }

      const id = pickString(item._id, item.id) ?? `mock-exam-${index}`;
      const name = pickString(item.name, item.mockExamName, item.title);
      if (!name) {
        return null;
      }

      return { id, name };
    })
    .filter((item): item is MockExamOption => item !== null);
};

const uploadAsset = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await API.post("/admin/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return pickString(response.data?.data?.key, response.data?.data?.url) ?? "";
};

const TemplatesDialog = ({
  open,
  onOpenChange,
  mode,
  selectedTemplate,
  onSaved,
}: TemplatesDialogProps) => {
  const [templateName, setTemplateName] = React.useState("");
  const [status, setStatus] = React.useState("active");
  const [courseId, setCourseId] = React.useState("");
  const [templateType, setTemplateType] = React.useState("lessons");
  const [templateTypeId, setTemplateTypeId] = React.useState("");
  const [pduClaimCode, setPduClaimCode] = React.useState("");
  const [deliveryFormat, setDeliveryFormat] = React.useState("");
  const [totalPDUsClaimable, setTotalPDUsClaimable] = React.useState("");
  const [totalContactHours, settotalContactHours] =
    React.useState("");
  const [trainerName, setTrainerName] = React.useState("");
  const [pmiATP, setPmiATP] = React.useState("");
  const [atpName, setAtpName] = React.useState("");
  const [issuingCompany, setIssuingCompany] = React.useState("");
  const [variables, setVariables] = React.useState<VariableRow[]>([
    ...DEFAULT_VARIABLES,
  ]);

  const [trainerSignatureFile, setTrainerSignatureFile] =
    React.useState<File | null>(null);
  const [trainerSignatureExisting, setTrainerSignatureExisting] =
    React.useState("");
  const [pmiLogoFile, setPmiLogoFile] = React.useState<File | null>(null);
  const [pmiLogoExisting, setPmiLogoExisting] = React.useState("");
  const [companyLogoFile, setCompanyLogoFile] = React.useState<File | null>(
    null
  );
  const [companyLogoExisting, setCompanyLogoExisting] = React.useState("");
  const [badgeLogoFile, setBadgeLogoFile] = React.useState<File | null>(null);
  const [badgeLogoExisting, setBadgeLogoExisting] = React.useState("");

  const [courses, setCourses] = React.useState<CourseOption[]>([]);
  const [isCoursesLoading, setIsCoursesLoading] = React.useState(false);
  const [mockExamOptions, setMockExamOptions] = React.useState<
    MockExamOption[]
  >([]);
  const [isMockExamOptionsLoading, setIsMockExamOptionsLoading] =
    React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const resetForm = React.useCallback(() => {
    setTemplateName("");
    setStatus("active");
    setCourseId("");
    setTemplateType("lessons");
    setTemplateTypeId("");
    setPduClaimCode("");
    setDeliveryFormat("");
    setTotalPDUsClaimable("");
    settotalContactHours("");
    setTrainerName("");
    setPmiATP("");
    setAtpName("");
    setIssuingCompany("");
    setVariables([...DEFAULT_VARIABLES]);
    setTrainerSignatureFile(null);
    setTrainerSignatureExisting("");
    setPmiLogoFile(null);
    setPmiLogoExisting("");
    setCompanyLogoFile(null);
    setCompanyLogoExisting("");
    setBadgeLogoFile(null);
    setBadgeLogoExisting("");
    setMockExamOptions([]);
    setIsMockExamOptionsLoading(false);
  }, []);

  const handleVariableChange = (
    index: number,
    field: "label" | "value",
    value: string
  ) => {
    setVariables((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      )
    );
  };

  const loadCourses = React.useCallback(async () => {
    try {
      setIsCoursesLoading(true);
      const response = await API.get("/admin/course");
      setCourses(extractCourses(response.data as unknown));
    } catch (error) {
      setCourses([]);
      toast.error("Failed to load courses.");
      console.error("Failed to fetch /admin/course:", error);
    } finally {
      setIsCoursesLoading(false);
    }
  }, []);

  const loadMockExamOptions = React.useCallback(async (selectedCourseId: string) => {
    try {
      setIsMockExamOptionsLoading(true);
      const response = await API.get("/admin/mock-exam-dropdown", {
        params: { courseId: selectedCourseId },
      });
      setMockExamOptions(extractMockExamOptions(response.data as unknown));
    } catch (error) {
      setMockExamOptions([]);
      toast.error("Failed to load mock exams.");
      console.error("Failed to fetch /admin/mock-exam-dropdown:", error);
    } finally {
      setIsMockExamOptionsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!open) {
      return;
    }

    loadCourses();
  }, [open, loadCourses]);

  React.useEffect(() => {
    if (!open || templateType !== "mockexam" || !courseId) {
      setMockExamOptions([]);
      setIsMockExamOptionsLoading(false);
      return;
    }

    loadMockExamOptions(courseId);
  }, [open, templateType, courseId, loadMockExamOptions]);

  React.useEffect(() => {
    if (!open || mode !== "edit" || !selectedTemplate) {
      return;
    }

    setTemplateName(selectedTemplate.templateName ?? "");
    setStatus(
      (selectedTemplate.status ?? "Active").toLowerCase() === "active"
        ? "active"
        : "inactive"
    );
    setCourseId(selectedTemplate.courseId ?? "");
    setTemplateType(selectedTemplate.templateType ?? "lessons");
    setTemplateTypeId(selectedTemplate.templateTypeId ?? "");
    setPduClaimCode(selectedTemplate.pduClaimCode ?? "");
    setDeliveryFormat(selectedTemplate.delivery ?? "");
    setTotalPDUsClaimable(selectedTemplate.totalPDUsClaimable ?? "");
    settotalContactHours(
      selectedTemplate.totalContactHours ?? ""
    );
    setTrainerName(selectedTemplate.trainerName ?? "");
    setPmiATP(selectedTemplate.pmiATP ?? "");
    setAtpName(selectedTemplate.atpName ?? "");
    setIssuingCompany(selectedTemplate.issuingCompany ?? "");
    setTrainerSignatureExisting(selectedTemplate.trainerSignature ?? "");
    setPmiLogoExisting(selectedTemplate.pmiLogo ?? "");
    setCompanyLogoExisting(selectedTemplate.companyLogo ?? "");
    setBadgeLogoExisting(selectedTemplate.badgeLogo ?? "");

    const existingVariables = Array.isArray(selectedTemplate.variables)
      ? selectedTemplate.variables
      : [];

    setVariables(
      DEFAULT_VARIABLES.map((fallbackVariable, index) => {
        const matchingVariable =
          existingVariables.find(
            (variable) => variable.key === fallbackVariable.key
          ) ?? existingVariables[index];

        return {
          key: fallbackVariable.key,
          label: matchingVariable?.label ?? "",
          value: matchingVariable?.value ?? "",
        };
      })
    );
  }, [open, mode, selectedTemplate]);

  const handleSave = async () => {
    if (!templateName.trim() || !courseId) {
      toast.error("Template name and course are required.");
      return;
    }

    if (templateType === "mockexam" && !templateTypeId) {
      toast.error("Please select a mock exam.");
      return;
    }

    try {
      setIsSaving(true);

      const [trainerSignature, pmiLogo, companyLogo, badgeLogo] =
        await Promise.all([
          trainerSignatureFile
            ? uploadAsset(trainerSignatureFile)
            : trainerSignatureExisting,
          pmiLogoFile ? uploadAsset(pmiLogoFile) : pmiLogoExisting,
          companyLogoFile ? uploadAsset(companyLogoFile) : companyLogoExisting,
          badgeLogoFile ? uploadAsset(badgeLogoFile) : badgeLogoExisting,
        ]);

      const selectedCourse = courses.find((item) => item.id === courseId);
      const payload = {
        ...(mode === "edit" && selectedTemplate?.id
          ? { templateId: selectedTemplate.id }
          : {}),
        templateName: templateName.trim(),
        status,
        courseId,
        templateType,
        templateTypeId: templateType === "mockexam" ? templateTypeId : "",
        courseName: selectedCourse?.name ?? "",
        pduClaimCode: pduClaimCode.trim(),
        deliveryFormat: deliveryFormat.trim(),
        totalPDUsClaimable: totalPDUsClaimable.trim(),
        totalContactHours: totalContactHours,
        trainerName: trainerName.trim(),
        pmiATP: pmiATP.trim(),
        atpName: atpName.trim(),
        issuingCompany: issuingCompany.trim(),
        trainerSignature,
        pmiLogo,
        companyLogo,
        badgeLogo,
        variables: variables
          .filter((item) => item.label.trim() || item.value.trim())
          .map((item) => ({
            key: item.key,
            label: item.label.trim(),
            value: item.value.trim(),
          })),
      };

      if (mode === "edit") {
        await API.put("/admin/certificate-template", payload);
        toast.success("Template updated successfully.");
      } else {
        await API.post("/admin/certificate-template", payload);
        toast.success("Template saved successfully.");
      }

      onSaved?.();
      onOpenChange(false);
      resetForm();
    } catch (error) {
      toast.error(mode === "edit" ? "Failed to update template." : "Failed to save template.");
      console.error("Failed to save certificate template:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) {
          resetForm();
        }
      }}
    >
      <DialogContent className="max-w-2xl gap-7">
        <DialogHeader className="gap-3">
          <img
            src={AddCertificateIcon}
            alt="Certificate Icon"
            className="max-w-[80px] md:max-w-[100px] m-auto"
          />
          <DialogTitle className="m-0 text-center text-black font-bold text-2xl md:text-3xl leading-[32px] md:leading-[46px]">
            {mode === "add"
              ? "Add Certificate Template"
              : "Edit Certificate Template"}
          </DialogTitle>
          <VisuallyHidden>
            <DialogDescription className="text-Black text-xl font-bold text-center !mt-[-10px]">
              Certificate template form
            </DialogDescription>
          </VisuallyHidden>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row items-end lg:items-center gap-4 w-full">
            <div className="space-y-1 w-full">
              <Label className="text-paragraph">Name of Template*</Label>
              <Input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Type Name of the Template"
              />
            </div>
            <div className="space-y-1 w-full">
              <Label className="text-paragraph">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">Course/Program Name*</Label>
            <Select
              value={courseId}
              onValueChange={(nextCourseId) => {
                setCourseId(nextCourseId);
                setTemplateTypeId("");
              }}
              disabled={isCoursesLoading || courses.length === 0}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={
                    isCoursesLoading ? "Loading courses..." : "Select course"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {courses.map((course) => (
                  <SelectItem key={course.id} value={course.id}>
                    {course.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">Template Type</Label>
            <Select
              value={templateType}
              onValueChange={(nextTemplateType) => {
                setTemplateType(nextTemplateType);
                setTemplateTypeId("");
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select template type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lessons">Lessons</SelectItem>
                <SelectItem value="mockexam">Mock Exam</SelectItem>
                <SelectItem value="other">Other</SelectItem>
                {/* <SelectItem value="mockexam">Mock Exam</SelectItem>
                <SelectItem value="practiceexam">Practice Exam</SelectItem> */}
              </SelectContent>
            </Select>
          </div>

          {templateType === "mockexam" && (
            <div className="space-y-1 w-full">
              <Label className="text-paragraph">Mock Exam</Label>
              <Select
                value={templateTypeId}
                onValueChange={setTemplateTypeId}
                disabled={
                  !courseId ||
                  isMockExamOptionsLoading ||
                  mockExamOptions.length === 0
                }
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      !courseId
                        ? "Select course first"
                        : isMockExamOptionsLoading
                          ? "Loading mock exams..."
                          : mockExamOptions.length === 0
                            ? "No mock exams found"
                            : "Select mock exam"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {mockExamOptions.map((mockExam) => (
                    <SelectItem key={mockExam.id} value={mockExam.id}>
                      {mockExam.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">PDU Claim Code</Label>
            <Input
              type="text"
              value={pduClaimCode}
              onChange={(e) => setPduClaimCode(e.target.value)}
              placeholder="Type PDU Claim Code"
            />
          </div>

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">Delivery Format</Label>
            <Input
              type="text"
              value={deliveryFormat}
              onChange={(e) => setDeliveryFormat(e.target.value)}
              placeholder="Type Delivery Format"
            />
          </div>

          <div className="flex flex-col lg:flex-row items-end lg:items-center gap-4 w-full">
            <div className="space-y-1 w-full">
              <Label className="text-paragraph">Total PDUs Claimable</Label>
              <Input
                type="text"
                value={totalPDUsClaimable}
                onChange={(e) => setTotalPDUsClaimable(e.target.value)}
                placeholder="Type explanation here"
              />
            </div>
            <div className="space-y-1 w-full">
              <Label className="text-paragraph">
                Total Contact Hours eligible
              </Label>
              <Input
                type="text"
                value={totalContactHours}
                onChange={(e) =>
                  settotalContactHours(e.target.value)
                }
                placeholder="Type explanation here"
              />
            </div>
          </div>

          {variables.map((variable, index) => (
            <div
              key={variable.key}
              className="flex flex-col lg:flex-row items-end lg:items-center gap-4 w-full p-2 lg:p-4 border border-[#E9E9E9] rounded-2xl"
            >
              <div className="space-y-1 w-full">
                <Label className="text-paragraph">{`Variable ${index + 1}`}</Label>
                <Input
                  type="text"
                  value={variable.label}
                  onChange={(e) =>
                    handleVariableChange(index, "label", e.target.value)
                  }
                  placeholder="Type explanation here"
                />
              </div>
              <div className="space-y-1 w-full">
                <Label className="text-paragraph">Value</Label>
                <Input
                  type="text"
                  value={variable.value}
                  onChange={(e) =>
                    handleVariableChange(index, "value", e.target.value)
                  }
                  placeholder="Enter Value"
                />
              </div>
            </div>
          ))}

          <div className="flex flex-col lg:flex-row items-end lg:items-center gap-4 w-full">
            <div className="space-y-1 w-full">
              <Label className="text-paragraph">Name of Trainer</Label>
              <Input
                type="text"
                value={trainerName}
                onChange={(e) => setTrainerName(e.target.value)}
                placeholder="Type Name Here"
              />
            </div>
            <div className="space-y-1 w-full">
              <Label className="text-paragraph">Signature of Trainer</Label>
              <FileUploadInput
                placeholder="Select file"
                value={trainerSignatureExisting}
                accept="image/*"
                maxImageSizeMB={2}
                onFileChange={setTrainerSignatureFile}
              />
            </div>
          </div>

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">PMI ATP</Label>
            <Input
              type="text"
              value={pmiATP}
              onChange={(e) => setPmiATP(e.target.value)}
              placeholder="Type Name Here"
            />
          </div>

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">ATP Name</Label>
            <Input
              type="text"
              value={atpName}
              onChange={(e) => setAtpName(e.target.value)}
              placeholder="Type Name Here"
            />
          </div>

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">PMI Logo</Label>
            <FileUploadInput
              placeholder="Select file"
              value={pmiLogoExisting}
              accept="image/*"
              maxImageSizeMB={2}
              onFileChange={setPmiLogoFile}
            />
          </div>

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">Issuing Company Name</Label>
            <Input
              type="text"
              value={issuingCompany}
              onChange={(e) => setIssuingCompany(e.target.value)}
              placeholder="Type Name Here"
            />
          </div>

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">Company Logo</Label>
            <FileUploadInput
              placeholder="Select file"
              value={companyLogoExisting}
              accept="image/*"
              maxImageSizeMB={2}
              onFileChange={setCompanyLogoFile}
            />
          </div>

          <div className="space-y-1 w-full">
            <Label className="text-paragraph">Badge Logo</Label>
            <FileUploadInput
              placeholder="Select file"
              value={badgeLogoExisting}
              accept="image/*"
              maxImageSizeMB={2}
              onFileChange={setBadgeLogoFile}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_2fr] gap-2 pt-4">
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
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

export default TemplatesDialog;
