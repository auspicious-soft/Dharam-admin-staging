"use client";

import * as React from "react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Input } from "@/components/ui/input";
import UploadIcon from "@/assets/upload-icon.png";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

import FileUploadInput from "../reusableComponents/FileUploadInput";
import RatingCourseSelect from "../RatingsReviews/RatingCourseSelect";

import API from "@/services/api";

const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: unknown } } }
    ).response;
    const backendMessage = response?.data?.message;
    if (typeof backendMessage === "string" && backendMessage.trim().length > 0) {
      return backendMessage;
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
};

interface FormState {
  courseId: string;
  fileCategory: FileCategory | "";
  fileName: string;
}

interface UploadFileDialogProps {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onSuccess: () => void;
}

const defaultForm: FormState = {
  courseId: "",
  fileCategory: "",
  fileName: "",
};

type FileCategory = "Image" | "Video" | "File";

const FILE_ACCEPT =
  ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar,.7z,.rtf,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/plain,text/csv,application/zip,application/x-zip-compressed,application/vnd.rar,application/x-7z-compressed,application/rtf";

const ACCEPT_BY_CATEGORY: Record<FileCategory, string> = {
  Image: "image/*",
  Video: "video/*",
  File: FILE_ACCEPT,
};

const IMAGE_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "gif",
  "webp",
  "svg",
  "bmp",
  "tif",
  "tiff",
  "ico",
  "heic",
  "heif",
  "avif",
]);

const VIDEO_EXTENSIONS = new Set([
  "mp4",
  "mov",
  "avi",
  "mkv",
  "webm",
  "m4v",
  "wmv",
  "flv",
  "mpeg",
  "mpg",
  "3gp",
]);

const FILE_EXTENSIONS = new Set([
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "txt",
  "csv",
  "zip",
  "rar",
  "7z",
  "rtf",
]);

const getFileExtension = (filename: string): string =>
  filename.split(".").pop()?.trim().toLowerCase() ?? "";

const isImageFile = (selectedFile: File): boolean => {
  if (selectedFile.type.startsWith("image/")) {
    return true;
  }

  return IMAGE_EXTENSIONS.has(getFileExtension(selectedFile.name));
};

const isVideoFile = (selectedFile: File): boolean => {
  if (selectedFile.type.startsWith("video/")) {
    return true;
  }

  return VIDEO_EXTENSIONS.has(getFileExtension(selectedFile.name));
};

const isGenericFile = (selectedFile: File): boolean => {
  if (isImageFile(selectedFile) || isVideoFile(selectedFile)) {
    return false;
  }

  return FILE_EXTENSIONS.has(getFileExtension(selectedFile.name));
};

const isFileMatchingCategory = (
  selectedFile: File,
  category: FileCategory | ""
): boolean => {
  if (!category) {
    return false;
  }

  if (category === "Image") {
    return isImageFile(selectedFile);
  }

  if (category === "Video") {
    return isVideoFile(selectedFile);
  }

  return isGenericFile(selectedFile);
};

const UploadFileDialog: React.FC<UploadFileDialogProps> = ({
  open,
  setOpen,
  onSuccess,
}) => {
  const [form, setForm] = useState<FormState>(defaultForm);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (field: keyof FormState, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const selectedAccept = form.fileCategory
    ? ACCEPT_BY_CATEGORY[form.fileCategory]
    : undefined;

  const categoryLabel = form.fileCategory || "selected category";

  const handleFileSelection = (selectedFile: File | null) => {
    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!form.fileCategory) {
      toast.error("Please select file category first");
      setFile(null);
      return;
    }

    if (!isFileMatchingCategory(selectedFile, form.fileCategory)) {
      toast.error(`Please select a valid ${categoryLabel.toLowerCase()} file`);
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  /* -------------------------
     Upload Handler
  ------------------------- */

  const handleUpload = async () => {
    if (!form.courseId || !form.fileCategory || !form.fileName || !file) {
      toast.error("All fields are required");
      return;
    }

    if (!isFileMatchingCategory(file, form.fileCategory)) {
      toast.error(`Selected file does not match ${categoryLabel.toLowerCase()}`);
      return;
    }

    try {
      setLoading(true);

      // Upload file
      const uploadData = new FormData();
      uploadData.append("file", file);

      const uploadRes = await API.post("/admin/upload", uploadData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const url = uploadRes.data?.data?.key;

      if (!url) {
        const uploadMessage = uploadRes.data?.message;
        toast.error(
          typeof uploadMessage === "string" && uploadMessage.trim().length > 0
            ? uploadMessage
            : "File upload failed",
        );
        return;
      }

      // Save metadata
      await API.post("/admin/upload-files", {
        courseId: form.courseId,
        url: url,
        fileName: form.fileName,
        fileCategory: form.fileCategory,
      });

      toast.success("File uploaded successfully");

      setForm(defaultForm);
      setFile(null);

      setOpen(false);
      onSuccess();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Upload failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl gap-7">
        <DialogHeader className="gap-3">
          <img
            src={UploadIcon}
            alt="Upload icon"
            className="max-w-[90px] m-auto"
          />

          <DialogTitle className="text-center text-black font-bold text-3xl">
            Upload File
          </DialogTitle>

          <VisuallyHidden>
            <DialogDescription />
          </VisuallyHidden>
        </DialogHeader>

        <div className="space-y-4">
          {/* Course */}
          <RatingCourseSelect
            value={form.courseId}
            onChange={(val) => handleChange("courseId", val)}
          />

          {/* Category */}
          <Select
            value={form.fileCategory}
            onValueChange={(val) => {
              handleChange("fileCategory", val);
              setFile(null);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select File Category" />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="Image">Image</SelectItem>
              <SelectItem value="Video">Video</SelectItem>
              <SelectItem value="File">File</SelectItem>
            </SelectContent>
          </Select>

          {/* Upload */}
          <FileUploadInput
            placeholder="Select File"
            accept={selectedAccept}
            value={file?.name || ""}
            maxImageSizeMB={form.fileCategory === "Image" ? 2 : undefined}
            onFileChange={handleFileSelection}
          />

          {/* File Name */}
          <Input
            placeholder="File Name"
            value={form.fileName}
            onChange={(e) => handleChange("fileName", e.target.value)}
          />

          {/* Submit */}
          <div className="flex justify-end pt-4">
            <Button
              className="w-full"
              onClick={handleUpload}
              disabled={loading}
            >
              {loading ? "Uploading..." : "Upload"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default UploadFileDialog;
