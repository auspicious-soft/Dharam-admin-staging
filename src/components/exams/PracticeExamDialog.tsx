"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileItem } from "./examsPage.data";
import MockExam from "@/assets/mock-exam.png";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import FileUploadInput from "../reusableComponents/FileUploadInput";
import API from "@/services/api";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data?: FileItem | null;
  nextOrder?: number;
  courseId?: string;
  onSaved?: () => void;
};

const PracticeExamDialog = ({
  open,
  onOpenChange,
  data,
  nextOrder = 1,
  courseId = "",
  onSaved,
}: Props) => {
  const navigate = useNavigate();
  const isEdit = Boolean(data);
  const [order, setOrder] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForm = useCallback(() => {
    setOrder(String(nextOrder > 0 ? nextOrder : 1));
    setName("");
    setPrice("");
    setFiles([]);
    setError(null);
  }, [nextOrder]);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (!isEdit || !data) {
      resetForm();
      return;
    }

    setOrder(data.order !== undefined ? String(data.order) : "");
    setName(data.name ?? "");
    setPrice(data.price !== undefined ? String(data.price) : "");
    setFiles([]);
    setError(null);
  }, [open, isEdit, data, nextOrder, resetForm]);

  const questionCount =
    isEdit && data
      ? String(data.numberOfQuestions ?? data.totalQuestions ?? "")
      : "";
  const durationLabel = isEdit && data ? data.timeInMin || "Untimed" : "";

  const validate = (): string | null => {
    if (!order.trim()) return "Order is required.";
    if (Number.isNaN(Number(order)) || Number(order) <= 0) {
      return "Order must be a valid number.";
    }
    if (!name.trim()) return "Please enter name.";
    if (!price.trim()) return "Please enter price.";
    if (Number.isNaN(Number(price)) || Number(price) < 0) {
      return "Price must be a valid non-negative number.";
    }

    if (!courseId) return "Please select a course.";
    if (!isEdit && files.length === 0) {
      return "Please upload at least one CSV file.";
    }
    if (isEdit && !data?.id) {
      return "Practice exam id is missing.";
    }

    const invalidFile = files.find(
      (file) =>
        !(
          file.type === "text/csv" ||
          file.name.toLowerCase().endsWith(".csv")
        )
    );
    if (invalidFile) return "Only CSV files are allowed.";

    return null;
  };

  const handleSave = async () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      toast.error(validationError);
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const formData = new FormData();
      const payloadPrice = Number(price);
      if (!isEdit) {
        formData.append("order", String(Number(order)));
      }
      formData.append("name", name.trim());
      formData.append("price", String(payloadPrice));
      formData.append("courseId", courseId);
      files.forEach((file) => {
        formData.append("file", file);
      });

      if (isEdit && data?.id) {
        formData.append("practiceExamId", data.id);
        await API.put(`/admin/practice-exam/${courseId}`, formData, );
        toast.success("Practice exam updated successfully.");
      } else {
        await API.post(`/admin/practice-exam/${courseId}`, formData);
        toast.success("Practice exam created successfully.");
      }
      onSaved?.();
      onOpenChange(false);
    } catch (saveError: unknown) {
      const message =
        (saveError as { response?: { data?: { message?: string } } })?.response
          ?.data?.message ||
        (isEdit
          ? "Failed to update practice exam."
          : "Failed to create practice exam.");
      setError(message);
      toast.error(message);
      console.error("Failed to save /admin/practice-exam:", saveError);
    } finally {
      setSaving(false);
    }
  };

  const handleViewQuestionnaire = () => {
    if (!data) {
      return;
    }

    const firstDomain = data.syllabus?.find((item) => item.domain?.trim())?.domain;
    const routeExamId = data.id?.trim();
    if (!routeExamId) {
      toast.error("Practice exam id is missing.");
      return;
    }

    const query = new URLSearchParams();
    if (courseId) {
      query.set("courseId", courseId);
    }
    if (data.name?.trim()) {
      query.set("examName", data.name.trim());
    }
    if (firstDomain?.trim()) {
      query.set("domainName", firstDomain.trim());
    }
    query.set("source", "practiceExam");

    onOpenChange(false);
    navigate(
      `/exams/practice-questionnaire/${encodeURIComponent(
        routeExamId
      )}?${query.toString()}`
    );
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
            {isEdit ? "Edit Practice Exam" : "Create a New Practice Exam"}
          </DialogTitle>
          {/* <DialogDescription className="text-Black text-xl font-bold text-center !mt-[-10px]">
            (Project Management Professional)
          </DialogDescription> */}
        </DialogHeader>
        <div className="space-y-4">
          {error && <p className="text-sm text-red-500">{error}</p>}

          {/* Mock Exam Name */}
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
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="flex flex-col lg:flex-row items-end lg:items-center gap-4 w-full">
            <div className="space-y-1 w-full">
              <Input
                type="number"
                placeholder="Price"
                value={price}
                min={0}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col lg:flex-row items-end lg:items-center gap-4 w-full">
            <div className="space-y-1 w-full">
              <Input
                type="text"
                placeholder="Number of Questions"
                value={questionCount}
                readOnly
                className="bg-[#e8e8e8] border-paragraph"
              />
            </div>
            <div className="space-y-1 w-full">
              <Input
                type="text"
                placeholder="Untimed"
                value={durationLabel}
                readOnly
                className="bg-[#e8e8e8] border-paragraph"
              />
            </div>
          </div>
          <div className="space-y-1 flex flex-col lg:flex-row gap-4 w-full">
            <div className="flex-1 w-full space-y-1">
              {isEdit ? (
                <div className="flex justify-between items-start flex-col gap-5 pb-2 ">
                  <Label className="text-paragraph">Questionnaire CSV</Label>
                  <div className="flex gap-2 w-full justify-between items-center flex-wrap">
                    <Button variant="link" onClick={handleViewQuestionnaire}>
                      View Questionnaire
                    </Button>
                  </div>
                  {/* <div className="w-full space-y-1">
                    <FileUploadInput
                      placeholder="Replace CSV files (optional)"
                      accept=".csv,text/csv"
                      multiple
                      onFilesChange={setFiles}
                    />
                    {files.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {files.length} file(s) selected for replacement.
                      </p>
                    )}
                  </div> */}
                </div>
              ) : (
                <div className="flex justify-between items-start flex-col gap-2 pb-2">
                  <Label className="text-paragraph">Select Questionnaire CSV</Label>
                  <div className="flex gap-2 w-full items-start lg:items-center flex-col md:flex-row">
                    <FileUploadInput
                      placeholder="Select CSV files"
                      accept=".csv,text/csv"
                      multiple
                      onFilesChange={setFiles}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_2fr] gap-2 pt-4">
            <DialogClose asChild>
              <Button variant="outline" disabled={saving}>
                Cancel
              </Button>
            </DialogClose>
            <Button type="button" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PracticeExamDialog;
