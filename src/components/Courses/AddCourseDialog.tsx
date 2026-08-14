import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CourseType } from "./courseType";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import CourseIcon from "@/assets/course-icon.png";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Switch } from "../ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import FileUploadInput from "../reusableComponents/FileUploadInput";
import { createCourse, updateCourse } from "./coursesApi";
import { BinMinusIn } from "iconoir-react";

interface AddCourseDialogProps {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  editData: CourseType | null;
  onSuccess: () => void;
}

type CourseFlags = {
  hasLessons: boolean;
  hasDomainTask: boolean;
  hasPracticeQuestion: boolean;
  hasMockExam: boolean;
  hasFlashCards: boolean;
  hasApplicationSupport: boolean;
  hasExamStrategy: boolean;
  hasCertificates: boolean;
};

const DEFAULT_COURSE_FLAGS: CourseFlags = {
  hasLessons: true,
  hasDomainTask: true,
  hasPracticeQuestion: true,
  hasMockExam: true,
  hasFlashCards: true,
  hasApplicationSupport: true,
  hasExamStrategy: true,
  hasCertificates: true,
};

const COURSE_FIELD_OPTIONS: Array<{
  key: keyof CourseFlags;
  label: string;
}> = [
  { key: "hasLessons", label: "Lessons" },
  { key: "hasDomainTask", label: "Domain Task" },
  { key: "hasPracticeQuestion", label: "Practice Question" },
  { key: "hasMockExam", label: "Mock Exam" },
  { key: "hasFlashCards", label: "Flash Cards" },
  { key: "hasApplicationSupport", label: "Application Support" },
  { key: "hasExamStrategy", label: "Exam Strategy" },
  { key: "hasCertificates", label: "Certificates" },
];

const AddCourseDialog: React.FC<AddCourseDialogProps> = ({
  open,
  setOpen,
  editData,
  onSuccess,
}) => {
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");
  const [image, setImage] = useState<File | null>(null);
  const [existingImage, setExistingImage] = useState<string | null>(null);
  const [imageInputKey, setImageInputKey] = useState(0);
  const [courseFlags, setCourseFlags] = useState<CourseFlags>(
    DEFAULT_COURSE_FLAGS
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    if (editData) {
      setName(editData.name);
      setStatus(editData.status);
      setExistingImage(editData.image?.trim() || null);
      setCourseFlags({
        hasLessons: editData.hasLessons,
        hasDomainTask: editData.hasDomainTask,
        hasPracticeQuestion: editData.hasPracticeQuestion,
        hasMockExam: editData.hasMockExam,
        hasFlashCards: editData.hasFlashCards,
        hasApplicationSupport: editData.hasApplicationSupport,
        hasExamStrategy: editData.hasExamStrategy,
        hasCertificates: editData.hasCertificates,
      });
    } else {
      setName("");
      setStatus("ACTIVE");
      setExistingImage(null);
      setCourseFlags(DEFAULT_COURSE_FLAGS);
    }

    setImage(null);
    setImageInputKey((prev) => prev + 1);
    setError(null);
  }, [editData, open]);

  const toggleField = (field: keyof CourseFlags) => {
    setCourseFlags((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError("Course name is required.");
      return;
    }

    const payload = {
      name: name.trim(),
      status,
      image,
      existingImage,
      ...courseFlags,
    };

    try {
      setLoading(true);
      setError(null);

      if (editData) {
        await updateCourse(editData._id, payload);
      } else {
        await createCourse(payload);
      }

      setOpen(false);
      onSuccess();
    } catch (error: unknown) {
      const apiMessage =
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof (error as { response?: unknown }).response === "object" &&
        (error as { response?: { data?: { message?: unknown } } }).response
          ?.data?.message
          ? (error as { response?: { data?: { message?: unknown } } }).response
              ?.data?.message
          : null;

      setError(
        typeof apiMessage === "string" && apiMessage.trim()
          ? apiMessage
          : "Failed to save course. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveImage = () => {
    setImage(null);
    setExistingImage(null);
    setImageInputKey((prev) => prev + 1);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl gap-7">
        <DialogHeader className="gap-3">
          <img
            src={CourseIcon}
            alt="Course Icon"
            className="max-w-[80px] md:max-w-[100px] m-auto"
          />
          <DialogTitle className="m-0 text-center text-black font-bold text-2xl md:text-3xl leading-[32px] md:leading-[46px]">
            {editData ? "Edit Course" : "Create New Course"}
          </DialogTitle>
          <VisuallyHidden>
            <DialogDescription></DialogDescription>
          </VisuallyHidden>
        </DialogHeader>

        <div className="space-y-4">
          <Input
            type="text"
            placeholder="Name of Course"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Select
            value={status}
            onValueChange={(val) => setStatus(val as "ACTIVE" | "INACTIVE")}
          >
            <SelectTrigger>
              <SelectValue placeholder="Active/Inactive" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="INACTIVE">Inactive</SelectItem>
            </SelectContent>
          </Select>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {COURSE_FIELD_OPTIONS.map((field) => (
              <div
                key={field.key}
                className="flex items-center justify-between gap-4 rounded-md border border-[#EDF1F3] px-3 py-2"
              >
                <Label htmlFor={field.key} className="text-sm text-black">
                  {field.label}
                </Label>
                <Switch
                  id={field.key}
                  checked={courseFlags[field.key]}
                  onCheckedChange={() => toggleField(field.key)}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center gap-4 w-full">
            <div className="flex-1">
              <FileUploadInput
                key={imageInputKey}
                placeholder="Browse Image (Optional)"
                value={existingImage || ""}
                accept="image/*"
                maxImageSizeMB={2}
                onFileChange={(file) => setImage(file)}
              />
            </div>
            <Button
              type="button"
              variant="destructive"
              className="!px-3"
              onClick={handleRemoveImage}
              disabled={!image && !existingImage}
              aria-label="Remove image"
              title="Remove image"
            >
              <BinMinusIn className="w-4 h-4" />
            </Button>
          </div>

          {error && <p className="text-destructive text-sm">{error}</p>}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_2fr] gap-2">
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Saving..." : "Save"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddCourseDialog;
