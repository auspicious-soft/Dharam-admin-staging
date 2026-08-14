import { useMemo, useState } from "react";
import { toast } from "sonner";
import API from "@/services/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import FileUploadInput from "@/components/reusableComponents/FileUploadInput";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type QuestionCsvType = "MCQ" | "DND" | "FIB";

type UploadQuestionsCsvDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId?: string;
  isPractice?: 0 | 1;
  onSuccess?: () => void;
};

const QUESTION_TYPES: QuestionCsvType[] = ["MCQ", "DND", "FIB"];

const initialFilesByType: Record<QuestionCsvType, File[]> = {
  MCQ: [],
  DND: [],
  FIB: [],
};

const UploadQuestionsCsvDialog = ({
  open,
  onOpenChange,
  courseId,
  isPractice = 0,
  onSuccess,
}: UploadQuestionsCsvDialogProps) => {
  const [filesByType, setFilesByType] =
    useState<Record<QuestionCsvType, File[]>>(initialFilesByType);
  const [uploading, setUploading] = useState(false);

  const totalSelectedFiles = useMemo(
    () => Object.values(filesByType).reduce((sum, files) => sum + files.length, 0),
    [filesByType]
  );

  const handleFilesChange = (type: QuestionCsvType, files: File[]) => {
    const invalid = files.some(
      (file) =>
        file.type !== "text/csv" && !file.name.toLowerCase().endsWith(".csv")
    );
    if (invalid) {
      toast.error("Only CSV files are allowed.");
      return;
    }

    setFilesByType((prev) => ({
      ...prev,
      [type]: files,
    }));
  };

  const resetState = () => {
    setFilesByType(initialFilesByType);
    setUploading(false);
  };

  const handleDialogChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      resetState();
    }
  };

  const handleUpload = async () => {
    if (!courseId) {
      toast.error("Please select a course first.");
      return;
    }

    const selectedEntries = QUESTION_TYPES.map((type) => ({
      type,
      files: filesByType[type],
    })).filter((entry) => entry.files.length > 0);

    if (selectedEntries.length === 0) {
      toast.error("Please upload at least one CSV file.");
      return;
    }

    try {
      setUploading(true);

      for (const entry of selectedEntries) {
        const formData = new FormData();
        entry.files.forEach((file) => formData.append("file", file));

        await API.post("/admin/questions", formData, {
          params: {
            courseId,
            isPractice,
          },
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
      }

      toast.success("CSV files uploaded successfully.");
      onSuccess?.();
      handleDialogChange(false);
    } catch (error) {
      console.error("Failed to upload question CSV files:", error);
      toast.error("Failed to upload CSV files.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Upload Questions CSV</DialogTitle>
          <DialogDescription>
            Upload CSV files by type. Supported types: MCQ, DND, and FIB.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {QUESTION_TYPES.map((type) => (
            <div key={type} className="space-y-2">
              <Label>{type} CSV Files</Label>
              <FileUploadInput
                placeholder={`Select ${type} CSV file(s)`}
                accept=".csv,text/csv"
                multiple
                onFilesChange={(files) => handleFilesChange(type, files)}
              />
            </div>
          ))}

          <p className="text-xs text-muted-foreground">
            Total selected files: {totalSelectedFiles}
          </p>
        </div>

        <DialogFooter className="grid grid-cols-2 gap-2">
          <DialogClose asChild>
            <Button variant="outline" disabled={uploading}>
              Cancel
            </Button>
          </DialogClose>
          <Button onClick={handleUpload} disabled={uploading}>
            {uploading ? "Uploading..." : "Upload CSV"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default UploadQuestionsCsvDialog;
