import React, { useCallback, useEffect, useRef, useState } from "react";
import { Upload } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { ModuleSection } from "@/components/LessonsVideos/ModuleSection";
import {
  Module,
  ApiModule,
  ApiLesson,
} from "@/components/LessonsVideos/lessonsVideostypes";
import { useNavigate } from "react-router-dom";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import {
  downloadSampleCsvModule,
  deleteModuleById,
  deleteLessonById,
  lessionVideosModules,
  uploadSampleCsvModule,
  deleteAllQuestion,
} from "@/components/LessonsVideos/lessionVideosModules";

const getApiErrorMessage = (err: unknown, fallback: string): string => {
  if (typeof err === "object" && err !== null && "response" in err) {
    const response = (err as { response?: { data?: { message?: unknown } } })
      .response;
    const backendMessage = response?.data?.message;
    if (
      typeof backendMessage === "string" &&
      backendMessage.trim().length > 0
    ) {
      return backendMessage;
    }
  }

  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }

  return fallback;
};

const LessonsVideos = () => {
  const navigate = useNavigate();
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [downloadingSample, setDownloadingSample] = useState(false);
  const [uploadingSample, setUploadingSample] = useState(false);
  const [deletingModuleId, setDeletingModuleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadModules = useCallback(async () => {
    if (!selectedCourse) {
      setModules([]);
      setError(null);
      return;
    }
    try {
      setLoading(true);
      setError(null);

      const res = await lessionVideosModules(selectedCourse);

      const formattedModules: Module[] = res.data.map((module: ApiModule) => {
        const lessonItems: Module["items"] = module.lessons
          .sort((a: ApiLesson, b: ApiLesson) => a.order - b.order)
          .map((lesson: ApiLesson) => {
            let type: "video" | "slide" | "quiz";

            if (lesson.fileType === "VIDEO") {
              type = "video";
            } else if (
              lesson.fileType === "PDF" ||
              lesson.fileType === "IMAGE"
            ) {
              type = "slide";
            } else {
              type = "quiz";
            }

            return {
              id: lesson._id,
              title: lesson.lessonName,
              duration: lesson.duration ?? "00:00",
              type,
              fileType: lesson.fileType,
              kind: "lesson",
              fileLink: lesson.fileLink,
              fileName: lesson.fileName,
              order: lesson.order,
            };
          });

        const videos = lessonItems.filter(
          (item) => item.type === "video",
        ).length;

        const slides = lessonItems.filter(
          (item) => item.type === "slide",
        ).length;

        const questions =
          typeof module.questions === "number"
            ? module.questions
            : lessonItems.filter((item) => item.type === "quiz").length;

        const items: Module["items"] =
          questions > 0
            ? [
                ...lessonItems,
                {
                  id: module._id,
                  title: "Questions",
                  duration: `${questions} Questions`,
                  type: "quiz",
                  kind: "question",
                  fileLink: "",
                  fileName: "",
                  order: lessonItems.length + 1,
                },
              ]
            : lessonItems;

        return {
          id: module._id,
          courseId: module.courseId,
          title: module.module,
          videos,
          slides,
          questions,
          items,
          introduction: module.moduleIntroduction,
          price: module.price,
          order: module.order,
          status: module.status,
          createdAt: module.createdAt,
          updatedAt: module.updatedAt,
        };
      });

      formattedModules.sort((a, b) => a.order - b.order);

      setModules(formattedModules);
    } catch (error) {
      console.error("Error fetching modules:", error);
      setModules([]);
      setError(getApiErrorMessage(error, "Failed to load modules."));
    } finally {
      setLoading(false);
    }
  }, [selectedCourse]);

  useEffect(() => {
    loadModules();
  }, [loadModules]);

  const handleDownloadSample = async () => {
    setError(null);
    setDownloadingSample(true);
    try {
      const { blob, filename } = await downloadSampleCsvModule();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading module sample CSV:", error);
      setError(getApiErrorMessage(error, "Failed to download sample CSV."));
    } finally {
      setDownloadingSample(false);
    }
  };

  const handleUploadClick = () => {
    setError(null);
    if (!selectedCourse) {
      setError("Please select a course first.");
      return;
    }
    fileInputRef.current?.click();
  };

  const handleUploadFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0] || null;
    e.target.value = "";
    if (!file) return;

    const isCsv =
      file.type === "text/csv" || file.name.toLowerCase().endsWith(".csv");
    if (!isCsv) {
      setError("Only CSV files are allowed.");
      return;
    }

    setUploadingSample(true);
    try {
      await uploadSampleCsvModule(selectedCourse, file);
      await loadModules();
    } catch (error) {
      console.error("Error uploading module CSV:", error);
      setError(getApiErrorMessage(error, "Failed to upload CSV."));
    } finally {
      setUploadingSample(false);
      // window.location.reload();
    }
  };

  const handleDeleteModule = async (id: string) => {
    setError(null);
    setDeletingModuleId(id);
    try {
      await deleteModuleById(id);
      await loadModules();
    } catch (error) {
      console.error("Error deleting module:", error);
      setError(getApiErrorMessage(error, "Failed to delete module."));
    } finally {
      setDeletingModuleId(null);
    }
  };

  const handleDeleteItem = async (id: string, kind?: string) => {
    setError(null);
    try {
      if (kind === "question") {
        await deleteAllQuestion(id);
      } else {
        await deleteLessonById(id);
      }
      await loadModules();
    } catch (error) {
      console.error("Error deleting lesson/question:", error);
      setError(getApiErrorMessage(error, "Failed to delete item."));
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">Lessons & Videos</h2>
        <CourseSelect value={selectedCourse} onChange={setSelectedCourse} />
      </div>

      <div className="flex md:justify-end items-center flex-wrap gap-3">
        <div className="flex gap-1 md:gap-3 items-center flex-wrap">
          <Button
            variant="outline"
            className="h-[44px] border-paragraph text-paragraph !text-xs"
            onClick={handleDownloadSample}
            disabled={downloadingSample}
          >
            {downloadingSample ? "Downloading..." : "Download Sample"}
          </Button>

          <Button
            variant="secondary"
            className="h-[44px]"
            onClick={handleUploadClick}
            disabled={uploadingSample}
          >
            <Upload className="w-4 h-4" />
            {uploadingSample ? "Uploading..." : "Upload File"}
          </Button>

          <Button
            variant="secondary"
            className="h-[44px]"
            onClick={() =>
              navigate(
                selectedCourse
                  ? `/lessons-videos/add-lessons-module?courseId=${selectedCourse}`
                  : "/lessons-videos/add-lessons-module",
              )
            }
          >
            Add Module
          </Button>
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".csv"
        onChange={handleUploadFileChange}
      />
      {error && <p className="text-red-500 text-sm">{error}</p>}
      {selectedCourse && loading && (
        <p className="text-paragraph text-sm">Loading modules...</p>
      )}

      {selectedCourse && !loading && !error && modules.length === 0 && (
        <p className="text-paragraph text-sm">
          No lessons and videos available for this course.
        </p>
      )}

      {modules.map((module, index) => (
        <ModuleSection
          key={module.id}
          module={module}
          defaultOpen={index === 0}
          onDeleteModule={handleDeleteModule}
          onDeleteItem={handleDeleteItem}
          isDeleting={deletingModuleId === module.id}
        />
      ))}
    </div>
  );
};

export default LessonsVideos;
