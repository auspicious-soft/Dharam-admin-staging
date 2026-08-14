import React, { useState, useEffect } from "react";
import TimeInput from "@/components/reusableComponents/TimeInput";
import RichTextEditor from "@/components/reusableComponents/RichTextEditor";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LessonData } from "@/components/LessonsVideos/editLession/Lessonservice";

interface FileUpload {
  id: string;
  fileName: string;
  duration: string;
  fileType: "" | "PDF" | "VIDEO" | "Video" | "Questionnaire";
  file: File | null;
  videoUrl: string;
}

interface VideoSlideFieldProps {
  initialData?: Partial<LessonData>;
  onChange?: (updated: Partial<LessonData>) => void;
}

const VideoSlideField = ({ initialData, onChange }: VideoSlideFieldProps) => {
  const [content, setContent] = useState("");

  const [fileUpload, setFileUpload] = useState<FileUpload>({
    id: "1-1",
    fileName: "",
    duration: "",
    fileType: "",
    file: null,
    videoUrl: "",
  });

  const isVideoType = (type?: string) =>
    type === "VIDEO" || type === "Video";

  const isPdfType = (type?: string) =>
    type === "PDF" || type === "Questionnaire";

  // Populate when initialData changes
  useEffect(() => {
    if (!initialData) return;

    setFileUpload((prev) => {
      const fileType = initialData.fileType ?? "";

      return {
        ...prev,
        fileName: initialData.lessonName ?? initialData.fileName ?? "",
        duration: isPdfType(fileType) ? "" : initialData.duration ?? "",
        fileType,
        videoUrl: isVideoType(fileType) || isPdfType(fileType)
          ? initialData.fileLink ?? ""
          : "",
      };
    });

    setContent(initialData.moduleIntroduction ?? "");
  }, [initialData]);

  const updateField = <K extends keyof FileUpload>(
    field: K,
    value: FileUpload[K]
  ) => {
    setFileUpload((prev) => {
      const updated = { ...prev, [field]: value };
      const fileTypeChanged = field === "fileType" && prev.fileType !== value;

      if (fileTypeChanged) {
        updated.videoUrl = "";
        updated.file = null;

        if (isPdfType(String(value))) {
          updated.duration = "";
        }
      }

      onChange?.({
        lessonName: updated.fileName,
        duration: updated.duration,
        fileType: updated.fileType as LessonData["fileType"],
        fileLink: isVideoType(updated.fileType) || isPdfType(updated.fileType)
          ? updated.videoUrl
          : "",
      });

      return updated;
    });
  };

  const handleContentChange = (value: string) => {
    setContent(value);
    onChange?.({ moduleIntroduction: value });
  };

  const isVideo = isVideoType(fileUpload.fileType);
  const isPdf = isPdfType(fileUpload.fileType);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label className="text-paragraph">Course Introduction</Label>
        <RichTextEditor value={content} onChange={handleContentChange} />
      </div>

      <div className="p-4 bg-white rounded-lg space-y-4 lg:pl-7">
        <div className="flex flex-col lg:flex-row gap-4 w-full">
          <Select
            value={
              initialData?.order !== undefined
                ? String(initialData.order)
                : ""
            }
            onValueChange={(val) =>
              onChange?.({ order: Number(val) })
            }
          >
            <SelectTrigger className="lg:max-w-36">
              <SelectValue placeholder="Select #" />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3].map((num) => (
                <SelectItem key={num} value={String(num)}>
                  {num}
                </SelectItem>
              ))}
            </SelectContent>
          </Select> 

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1">
            <Input
              type="text"
              placeholder="Name of file"
              value={fileUpload.fileName}
              onChange={(e) =>
                updateField("fileName", e.target.value)
              }
            />

            <TimeInput
              value={fileUpload.duration}
              onChange={(value) =>
                updateField("duration", value)
              }
              disabled={isPdf}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          <Select
            value={fileUpload.fileType}
            onValueChange={(value) =>
              updateField("fileType", value)
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select file type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PDF">PDF</SelectItem>
              <SelectItem value="VIDEO">Video</SelectItem>
            </SelectContent>
          </Select>

          {(isVideo || isPdf) && (
            <Input
              type="url"
              placeholder={isVideo ? "Enter video URL" : "Enter PDF URL"}
              value={fileUpload.videoUrl}
              onChange={(e) =>
                updateField("videoUrl", e.target.value)
              }
            />
          )}
        </div>
      </div>
    </div>
  );
};
export default VideoSlideField;
