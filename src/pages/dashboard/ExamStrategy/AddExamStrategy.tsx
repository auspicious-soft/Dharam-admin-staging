import React, { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BinMinusIn } from "iconoir-react";
import SuccessfullyIcon from "@/assets/successfully-icon.png";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import QuestionSuccessDialog from "@/components/dialogs/QuestionSuccessDialog";
import API from "@/services/api";
import {
  useBlocker,
  useNavigate,
  useParams,
  useLocation,
} from "react-router-dom";

interface FileUpload {
  id: string; // _id from API — empty string means new file
  fileName: string;
  fileType: "" | "PDF" | "VIDEO" | "IMAGE";
  fileLink: string;
  isNew: boolean; // ✅ track if this is a newly added file
}

interface ModuleState {
  _id: string;
  courseId: string;
  name: string;
  price: number;
  data: { _id: string; fileName: string; fileType: string; fileLink: string }[];
}

const VIDEO_EXTENSIONS = [".mp4", ".webm", ".mov", ".m4v", ".avi", ".mkv", ".wmv"];

const resolveFileUrl = (fileLink: string): string => {
  const trimmedLink = fileLink.trim();
  if (!trimmedLink) {
    return "";
  }

  if (/^https?:\/\//i.test(trimmedLink)) {
    return trimmedLink;
  }

  const bucketBaseUrl = String(import.meta.env.VITE_AWS_BUCKET_PATH ?? "");
  if (!bucketBaseUrl) {
    return trimmedLink;
  }

  return `${bucketBaseUrl.replace(/\/+$/, "")}/${trimmedLink.replace(/^\/+/, "")}`;
};

const getFilePath = (fileLink: string): string => {
  const resolvedUrl = resolveFileUrl(fileLink);

  try {
    return new URL(resolvedUrl, window.location.origin).pathname.toLowerCase();
  } catch {
    return resolvedUrl.split("?")[0]?.split("#")[0]?.toLowerCase() ?? "";
  }
};

const isValidFileLinkForType = (
  fileLink: string,
  fileType: FileUpload["fileType"],
): boolean => {
  const filePath = getFilePath(fileLink);

  if (fileType === "PDF") {
    return filePath.endsWith(".pdf");
  }

  if (fileType === "VIDEO") {
    return VIDEO_EXTENSIONS.some((extension) => filePath.endsWith(extension));
  }

  return true;
};

const getFileTypeValidationMessage = (fileType: FileUpload["fileType"]): string => {
  if (fileType === "PDF") {
    return "PDF file link must end with .pdf";
  }

  if (fileType === "VIDEO") {
    return `Video file link must end with ${VIDEO_EXTENSIONS.join(", ")}`;
  }

  return "Invalid file link";
};

const AddExamStrategy = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();

  const isEditMode = Boolean(id);
  const moduleData = (location.state as { moduleData?: ModuleState })
    ?.moduleData;

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [price, setPrice] = useState("");
  const [loading, setLoading] = useState(false);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const allowNavigationRef = useRef(false);
  const [files, setFiles] = useState<FileUpload[]>([
    { id: "", fileName: "", fileType: "", fileLink: "", isNew: true },
  ]);

  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (allowNavigationRef.current) {
      return false;
    }

    const currentPath = `${currentLocation.pathname}${currentLocation.search}${currentLocation.hash}`;
    const nextPath = `${nextLocation.pathname}${nextLocation.search}${nextLocation.hash}`;
    return currentPath !== nextPath;
  });

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowNavigationRef.current) {
        return;
      }

      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  useEffect(() => {
    if (blocker.state === "blocked") {
      setLeaveDialogOpen(true);
    }
  }, [blocker.state]);

  useEffect(() => {
    if (!isEditMode || !moduleData) return;

    setCategoryName(moduleData.name ?? "");
    setPrice(String(moduleData.price ?? ""));
    setSelectedCourse(moduleData.courseId ?? "");

    const prefilled: FileUpload[] = (moduleData.data ?? []).map((item) => ({
      id: item._id ?? "",
      fileName: item.fileName ?? "",
      fileType: (item.fileType as FileUpload["fileType"]) ?? "",
      fileLink: item.fileLink ?? "",
      isNew: false, // ✅ existing files
    }));

    setFiles(
      prefilled.length > 0
        ? prefilled
        : [{ id: "", fileName: "", fileType: "", fileLink: "", isNew: true }],
    );
  }, [isEditMode, moduleData]);

  const addFile = () => {
    setFiles((prev) => [
      ...prev,
      { id: "", fileName: "", fileType: "", fileLink: "", isNew: true }, // ✅ new file
    ]);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const updateFile = (
    index: number,
    field: keyof FileUpload,
    value: string,
  ) => {
    setFiles((prev) =>
      prev.map((f, i) => (i === index ? { ...f, [field]: value } : f)),
    );
  };

  const handleSaveChanges = async () => {
    try {
      if (!isEditMode && !selectedCourse) return alert("Please select course");
      if (!categoryName) return alert("Enter category name");
      if (!price) return alert("Enter price");
      setLoading(true);
      const formattedFiles = files.map((file, index) => {
        if (!file.fileName) throw new Error("File name is required");
        if (!file.fileType) throw new Error("Select file type");
        if (!file.fileLink) throw new Error("Enter file link");
        if (!isValidFileLinkForType(file.fileLink, file.fileType)) {
          throw new Error(
            `${file.fileName || `File ${index + 1}`}: ${getFileTypeValidationMessage(file.fileType)}`
          );
        }

        // ✅ only include id if it's a non-empty string (existing file)
        // never send id: "" — server rejects empty string
        const entry: Record<string, unknown> = {
          fileName: file.fileName,
          fileType: file.fileType,
          fileLink: file.fileLink,
        };
        if (file.id && file.id.trim() !== "") {
          entry.id = file.id;
        }
        return entry;
      });

      if (isEditMode) {
        const payload = {
          examStrategyId: id, 
          name: categoryName,
          price: Number(price),
          data: formattedFiles,
        };
        await API.put(`/admin/exam-strategy/${selectedCourse}`, payload);
      } else {
        const payload = {
          name: categoryName,
          price: Number(price),
          data: formattedFiles,
        };
        await API.post(`/admin/exam-strategy/${selectedCourse}`, payload);
      }

      allowNavigationRef.current = true;
      setIsDialogOpen(true);
    } catch (error: unknown) {
      if (error instanceof Error) {
        alert(error.message);
      } else {
        const e = error as Record<string, unknown>;
        const res = e?.response as
          | { status?: number; data?: unknown }
          | undefined;
        alert(`Failed\nStatus: ${res?.status}\n${JSON.stringify(res?.data)}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRequestLeave = () => {
    navigate("/exam-strategy");
  };

  const handleStayOnPage = () => {
    setLeaveDialogOpen(false);
    if (blocker.state === "blocked") {
      blocker.reset();
    }
  };

  const handleLeaveWithoutSaving = () => {
    allowNavigationRef.current = true;
    setLeaveDialogOpen(false);

    if (blocker.state === "blocked") {
      blocker.proceed();
      return;
    }

    navigate("/exam-strategy");
  };

  return (
    <>
      <div className="flex flex-col gap-5 ">
        <div className="flex justify-between flex-wrap gap-4 items-center">
          <h2 className="text-2xl font-bold">
            {isEditMode ? "Edit Exam Strategy " : "Add Exam Strategy "}
          </h2>
          <CourseSelect
            value={selectedCourse}
            onChange={setSelectedCourse}
            disabled={isEditMode}
            autoSelect={!isEditMode}
          />
        </div>

        <div className="flex flex-col p-4 bg-blue-50 rounded-[20px] gap-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Input
              type="text"
              placeholder="Name of Category"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
            />
            <Input
              type="number"
              placeholder="Enter Price"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </div>

          <div className="space-y-3 lg:pl-7">
            {files.map((file, index) => (
              <div
                key={index}
                className="flex flex-col items-end gap-4 p-4 lg:p-4 bg-white rounded-lg w-full"
              >
                {files.length > 1 && (
                  <Button
                    onClick={() => removeFile(index)}
                    className="!bg-[#f50927] rounded-md text-white transition-colors !p-[7.50px] !text-xs !max-w-[90px]"
                  >
                    <BinMinusIn className="w-3 h-3" /> Remove
                  </Button>
                )}

                <Input
                  type="text"
                  placeholder="Name of file"
                  value={file.fileName}
                  onChange={(e) => updateFile(index, "fileName", e.target.value)}
                />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 w-full">
                  <Select
                    value={file.fileType}
                    onValueChange={(value) =>
                      updateFile(index, "fileType", value)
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

                  <Input
                    type="text"
                    placeholder="Enter URL or S3 key"
                    value={file.fileLink}
                    onChange={(e) =>
                      updateFile(index, "fileLink", e.target.value)
                    }
                  />
                </div>
                {isEditMode && file.fileLink.trim() && (
                  <div className="flex justify-end w-full">
                    <a
                      href={resolveFileUrl(file.fileLink)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary_blue text-sm font-medium underline"
                    >
                      {file.fileType === "PDF" ? "View PDF" : "View Video"}
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button onClick={addFile} className="text-blue-600 underline text-sm">
              + Add New
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pt-2 max-w-xl ml-auto w-full ">
          <Button variant="outline" onClick={handleRequestLeave}>
            Cancel
          </Button>
          <Button
            className="w-full"
            onClick={handleSaveChanges}
            disabled={loading}
          >
            {loading
              ? isEditMode
                ? "Saving Changes..."
                : "Saving..."
              : isEditMode
                ? "Save Changes"
                : "Save"}
          </Button>
        </div>
        {/* Success Dialog */}
        <QuestionSuccessDialog
          open={isDialogOpen}
          onClose={() => {
            setIsDialogOpen(false);
            allowNavigationRef.current = true;
            navigate("/exam-strategy");
          }}
          icon={SuccessfullyIcon}
          title={isEditMode ? "Updated Successfully" : "Saved Successfully"}
        />
      </div>

      <AlertDialog
        open={leaveDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            handleStayOnPage();
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes on this exam strategy. If you leave now,
              your updates will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleStayOnPage}>
              Stay
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleLeaveWithoutSaving}>
              Leave Without Saving
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default AddExamStrategy;
