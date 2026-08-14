import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger, 
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { BinMinusIn } from "iconoir-react";
import SuccessfullyIcon from "@/assets/successfully-icon.png";
import TimeInput from "@/components/reusableComponents/TimeInput";
import RichTextEditor from "@/components/reusableComponents/RichTextEditor";
import { Label } from "@/components/ui/label";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import QuestionSuccessDialog from "@/components/dialogs/QuestionSuccessDialog";
import FileUploadInput from "@/components/reusableComponents/FileUploadInput";
import {
  createLessons,
  createModule,
  deleteModuleByAdminModuleId,
  downloadLessonQuestionDNDSampleCSV,
  downloadLessonQuestionFIBSampleCSV,
  downloadLessonQuestionMCQSampleCSV,
  LessonPayload,
  lessionVideosModules,
  uploadLessonQuestionSampleCSV,
} from "@/components/LessonsVideos/lessionVideosModules";

interface FileUpload {
  id: string;
  fileName: string;
  duration: string;
  fileType: string;
  file: File | null;
  enterUrl: string;
  order: string;
}

interface UploadSection {
  id: string;
  title: string;
  files: FileUpload[];
}

const parseApiFileType = (
  ft: FileUpload["fileType"]
): LessonPayload["fileType"] | null => {
  const normalized = ft.trim().toUpperCase();
  if (normalized === "VIDEO") return "VIDEO";
  if (normalized === "PDF") return "PDF";
  if (normalized === "QUIZ" || normalized === "QUESTIONNAIRE") return "QUIZ";
  if (normalized === "IMAGE") return "IMAGE";
  return null;
};

const isPdfUrl = (value: string): boolean => {
  const urlWithoutQuery = value.trim().split("#")[0].split("?")[0];

  try {
    return decodeURIComponent(urlWithoutQuery).toLowerCase().endsWith(".pdf");
  } catch {
    return urlWithoutQuery.toLowerCase().endsWith(".pdf");
  }
};

const emptyFile = (order = 1): FileUpload => ({
  id: `${Date.now()}-${order}`,
  fileName: "",
  duration: "",
  fileType: "",
  file: null,
  enterUrl: "",
  order: String(order),
});

const hasLessonDetails = (file: FileUpload): boolean =>
  Boolean(
    file.fileName.trim() ||
      file.duration.trim() ||
      file.fileType ||
      file.enterUrl.trim(),
  );

const getPlainText = (html: string): string =>
  html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();

const getApiErrorMessage = (
  err: unknown,
  fallback: string,
): string => {
  if (typeof err === "object" && err !== null && "response" in err) {
    const response = (
      err as { response?: { data?: { message?: unknown } } }
    ).response;
    const backendMessage = response?.data?.message;
    if (typeof backendMessage === "string" && backendMessage.trim().length > 0) {
      return backendMessage;
    }
  }

  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }

  return fallback;
};

const AddLessonsModule = () => {
  const navigate = useNavigate();
  const { id: moduleId } = useParams<{ id: string }>();
  const isEditMode = Boolean(moduleId);
  const [searchParams] = useSearchParams();
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [content, setContent] = useState("");
  const [moduleName, setModuleName] = useState("");
  const [modulePrice, setModulePrice] = useState("");
  const [moduleOrder, setModuleOrder] = useState("1");
  const [loading, setLoading] = useState(false);
  const [loadingModule, setLoadingModule] = useState(false);
  const [downloadingSample, setDownloadingSample] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questionnaireFiles, setQuestionnaireFiles] = useState<File[]>([]);

  const [uploadSections, setUploadSections] = useState<UploadSection[]>([
    { id: "1", title: "", files: [emptyFile(1)] },
  ]);

  useEffect(() => {
    const courseId = searchParams.get("courseId");
    if (courseId) {
      setSelectedCourse(courseId);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isEditMode || !moduleId || !selectedCourse) {
      return;
    }

    const loadModule = async () => {
      try {
        setLoadingModule(true);
        setError(null);

        const res = await lessionVideosModules(selectedCourse);
        const target = res.data.find((module) => module._id === moduleId);
        if (!target) {
          setError("Module not found.");
          return;
        }

        setModuleName(target.module ?? "");
        setModulePrice(String(target.price ?? ""));
        setModuleOrder(String(target.order ?? 1));
        setContent(target.moduleIntroduction ?? "");
        setQuestionnaireFiles([]);

        setUploadSections([
          {
            id: "1",
            title: target.module,
            files: [emptyFile(1)],
          },
        ]);
      } catch (loadError) {
        console.error("Error loading module details:", loadError);
        setError("Failed to load module details.");
      } finally {
        setLoadingModule(false);
      }
    };

    loadModule();
  }, [isEditMode, moduleId, selectedCourse]);

  // ─── File helpers ────────────────────────────────────────────────────────

  const addFileUpload = (sectionId: string) => {
    setUploadSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? { ...section, files: [...section.files, emptyFile(section.files.length + 1)] }
          : section
      )
    );
  };

  const removeFileUpload = (sectionId: string, fileId: string) => {
    setUploadSections((prev) =>
      prev.map((section) => {
        if (section.id !== sectionId) return section;
        // After removal, re-assign order values to stay sequential
        const updated = section.files
          .filter((f) => f.id !== fileId)
          .map((f, i) => ({ ...f, order: String(i + 1) }));
        return { ...section, files: updated };
      })
    );
  };

  const updateFileUpload = (
    sectionId: string,
    fileId: string,
    field: keyof FileUpload,
    value: unknown
  ) => {
    setUploadSections((prev) =>
      prev.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              files: section.files.map((f) =>
                f.id === fileId ? { ...f, [field]: value } : f
              ),
            }
          : section
      )
    );
  };

  // ─── Build lessons payload ───────────────────────────────────────────────

  const buildLessons = (): LessonPayload[] =>
    uploadSections
      .flatMap((s) => s.files)
      .filter(hasLessonDetails)
      .map((f) => {
        const parsedType = parseApiFileType(f.fileType);
        const fileType = parsedType ?? "IMAGE";

        return {
          lessonName: f.fileName,
          fileName: f.fileName,
          fileType,
          fileLink: f.enterUrl,
          order: Number(f.order) || 1,
          ...(fileType !== "PDF" && f.duration ? { duration: f.duration } : {}),
        };
      });

  // ─── Save ────────────────────────────────────────────────────────────────

  const validateForm = (): string | null => {
    if (!selectedCourse) return "Course is required.";
    if (!moduleName.trim()) return "Module name is required.";
    if (!modulePrice.trim()) return "Module price is required.";
    if (Number.isNaN(Number(modulePrice))) return "Module price must be a number.";
    if (Number.isNaN(Number(moduleOrder))) return "Module order must be a number.";

    const allFiles = uploadSections.flatMap((s) => s.files).filter(hasLessonDetails);

    for (let i = 0; i < allFiles.length; i += 1) {
      const f = allFiles[i];
      if (!f.fileName.trim() || !f.fileType || !f.enterUrl.trim()) {
        return `Lesson name, file type and URL are required (row ${i + 1}).`;
      }

      const parsedType = parseApiFileType(f.fileType);
      if (!parsedType) {
        return `File type must be one of PDF, VIDEO, IMAGE, QUIZ (row ${i + 1}).`;
      }

      if (parsedType === "PDF" && !isPdfUrl(f.enterUrl)) {
        return `PDF URL must point to a .pdf file (row ${i + 1}).`;
      }

      if (parsedType !== "PDF" && !f.duration.trim()) {
        return `Duration (hh:mm) is required for non-PDF files (row ${i + 1}).`;
      }
    }

    const nonCsv = questionnaireFiles.find(
      (file) =>
        !(
          file.type === "text/csv" ||
          file.name.toLowerCase().endsWith(".csv")
        )
    );
    if (nonCsv) return "Only CSV files are allowed.";

    return null;
  };

  const handleSaveChanges = async () => {
    setError(null);
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    let createdModuleId: string | null = null;
    try {
      if (isEditMode) {
        const targetModuleId = moduleId ?? "";
        if (!targetModuleId) {
          throw new Error("Module ID is missing.");
        }

        const lessonsToCreate = uploadSections
          .flatMap((s) => s.files)
          .filter(hasLessonDetails)
          .map((file) => {
            const parsedType = parseApiFileType(file.fileType);
            if (!parsedType) {
              throw new Error("Invalid file type.");
            }

            return {
              price: Number(modulePrice),
              lessonName: file.fileName.trim(),
              fileName: file.fileName.trim(),
              fileType: parsedType,
              fileLink: file.enterUrl.trim(),
              duration:
                parsedType !== "PDF" && file.duration.trim()
                  ? file.duration.trim()
                  : null,
            };
          });

        if (lessonsToCreate.length > 0) {
          await createLessons({
            moduleId: targetModuleId,
            lessons: lessonsToCreate,
          });
        }
      } else {
        const moduleIntroduction = getPlainText(content) ? content : moduleName.trim();
        const payload = {
          module: moduleName,
          moduleIntroduction,
          order: Number(moduleOrder) || 1,
          price: Number(modulePrice) || 0,
          lessons: buildLessons(),
        };

        const response = await createModule({
          courseId: selectedCourse,
          ...payload,
        });

        createdModuleId = response?.data?._id ?? null;
        if (!createdModuleId) {
          throw new Error("Module ID missing in response.");
        }

        for (const file of questionnaireFiles) {
          try {
            await uploadLessonQuestionSampleCSV(selectedCourse, createdModuleId, file);
          } catch (uploadError) {
            try {
              await deleteModuleByAdminModuleId(createdModuleId);
            } catch (rollbackError) {
              console.error("Failed to rollback module after CSV upload error:", rollbackError);
            }

            throw uploadError;
          }
        }
      }
      setIsDialogOpen(true);
      setQuestionnaireFiles([]);
    } catch (err) {
      console.error("Error saving module:", err);
      setError(getApiErrorMessage(err, "Something went wrong. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleSuccessClose = () => {
    setIsDialogOpen(false);
    navigate("/lessons-videos");
  };

  const handleDownloadSample = async () => {
    setError(null);
    setDownloadingSample(true);
    try {
      const downloads = [
        await downloadLessonQuestionDNDSampleCSV(),
        await downloadLessonQuestionFIBSampleCSV(),
        await downloadLessonQuestionMCQSampleCSV(),
      ];

      downloads.forEach(({ blob, filename }) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      });
    } catch (err) {
      console.error("Error downloading sample CSV:", err);
      setError("Failed to download sample file. Please try again.");
    } finally {
      setDownloadingSample(false);
    }
  };

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">
          {isEditMode ? "Add Tasks" : "Add Module"}
        </h2>

        {/* Fix 1: placeholder="Select Course" passed into CourseSelect */}
        {/* autoSelect={false} → shows "Select Course" placeholder, no auto-pick */}
        <div className="flex gap-1 md:gap-3 items-center">
        {!isEditMode && (
          <Button
            variant="outline"
            className="h-[44px] border-paragraph text-paragraph !text-xs"
            onClick={handleDownloadSample}
            disabled={downloadingSample}
          >
            {downloadingSample ? "Downloading..." : "Download Questionnaire Sample"}
          </Button>
        )}
        <CourseSelect
          value={selectedCourse}
          onChange={setSelectedCourse}
          autoSelect={false}
        /> </div>
      </div>

      {loadingModule && <p className="text-paragraph text-sm">Loading module details...</p>}

      <div className="flex flex-col p-4 bg-blue-50 rounded-[20px] gap-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 w-full">
          <Input
            type="text"
            placeholder="Name of Module"
            value={moduleName}
            onChange={(e) => setModuleName(e.target.value)}
            readOnly={isEditMode}
            disabled={isEditMode}
          />
          <Input
            type="number"
            placeholder="Enter Price"
            value={modulePrice}
            onChange={(e) => setModulePrice(e.target.value)}
            readOnly={isEditMode}
            min={0}
            disabled={isEditMode}
          />
        </div>

        {!isEditMode && (
          <div className="flex flex-col gap-2">
            <Label className="text-paragraph">Course Introduction</Label>
            <RichTextEditor value={content} onChange={setContent} />
          </div>
        )}

        {uploadSections.map((section) => (
          <div key={section.id} className="flex flex-col gap-2">
            <div className="space-y-4">
              <div className="space-y-3 lg:pl-7">
                {section.files.map((fileUpload) => {
                  const isPdfFile = parseApiFileType(fileUpload.fileType) === "PDF";

                  return (
                  <div
                    key={fileUpload.id}
                    className="flex flex-col items-end gap-4 p-4 bg-white rounded-lg w-full"
                  >
                    {section.files.length > 1 && (
                      <Button
                        onClick={() => removeFileUpload(section.id, fileUpload.id)}
                        className="!bg-[#f50927] rounded-md text-white !p-[7.50px] !text-xs !max-w-[90px]"
                      >
                        <BinMinusIn className="w-3 h-3" /> Remove
                      </Button>
                    )}

                    <div className="flex flex-col lg:flex-row items-end lg:items-center gap-4 w-full">
                      {!isEditMode && (
                        <Select
                          value={fileUpload.order}
                          onValueChange={(value) =>
                            updateFileUpload(section.id, fileUpload.id, "order", value)
                          }
                        >
                          <SelectTrigger className="lg:max-w-36">
                            <SelectValue placeholder="Select #" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: section.files.length }, (_, i) => i + 1).map((n) => (
                              <SelectItem key={n} value={String(n)}>
                                {n}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 w-full">
                        <Input
                          type="text"
                          placeholder="Name of file"
                          value={fileUpload.fileName}
                          onChange={(e) =>
                            updateFileUpload(section.id, fileUpload.id, "fileName", e.target.value)
                          }
                        />
                        <TimeInput
                          value={fileUpload.duration}
                          onChange={(value) =>
                            updateFileUpload(section.id, fileUpload.id, "duration", value)
                          }
                          disabled={isPdfFile}
                        />
                      </div>
                    </div>

                    <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-2 flex-1">
                      <Select
                        value={fileUpload.fileType}
                        onValueChange={(value) => {
                          updateFileUpload(section.id, fileUpload.id, "fileType", value);
                          if (parseApiFileType(value) === "PDF") {
                            updateFileUpload(section.id, fileUpload.id, "duration", "");
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select file type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PDF">PDF</SelectItem>
                          <SelectItem value="Video">Video</SelectItem>
                        </SelectContent>
                      </Select>

                      <Input
                        type="url"
                        placeholder="Enter URL"
                        value={fileUpload.enterUrl}
                        onChange={(e) =>
                          updateFileUpload(section.id, fileUpload.id, "enterUrl", e.target.value)
                        }
                      />
                    </div>
                  </div>
                );
                })}
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => addFileUpload(section.id)}
                  className="text-blue-600 underline text-sm"
                >
                  + Add New
                </button>
              </div>

              {!isEditMode && (
                <div className="space-y-3 lg:pl-7">
                  <div className="flex flex-col items-end gap-4 p-4 bg-white rounded-lg w-full">
                    <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-2 flex-1">
                      <div className="flex flex-col">
                        <label htmlFor="Questionnaire">Questionnaire</label>
                        <span className="text-xs text-paragraph">
                          Download the sample from the above button.
                        </span>
                      </div>
                      <FileUploadInput
                        placeholder="Select file"
                        accept=".csv"
                        multiple
                        onFilesChange={(files) => setQuestionnaireFiles(files)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {error && <p className="text-red-500 text-sm text-right">{error}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pt-2 max-w-xl ml-auto w-full">
        <Button
          variant="outline"
          disabled={loading || loadingModule}
          onClick={() => navigate("/lessons-videos")}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="w-full"
          onClick={handleSaveChanges}
          disabled={loading || loadingModule}
        >
          {loading ? "Saving..." : isEditMode ? "Update Module" : "Save Changes"}
        </Button>
      </div>

      <QuestionSuccessDialog
        open={isDialogOpen}
        onClose={handleSuccessClose}
        icon={SuccessfullyIcon}
        title="Saved Successfully"
      />
    </div>
  );
};

export default AddLessonsModule;
