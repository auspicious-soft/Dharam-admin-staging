import React, { useState, useEffect } from "react";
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
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import QuestionSuccessDialog from "@/components/dialogs/QuestionSuccessDialog";
import API from "@/services/api";
import { useNavigate, useParams, useLocation } from "react-router-dom";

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

const AddApplicationSupport = () => {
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
  const [files, setFiles] = useState<FileUpload[]>([
    { id: "", fileName: "", fileType: "", fileLink: "", isNew: true },
  ]);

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
      const formattedFiles = files.reduce<Record<string, unknown>[]>(
        (acc, file, index) => {
          const fileName = file.fileName.trim();
          const fileLink = file.fileLink.trim();
          const fileType = file.fileType;
          const hasAnyFileData = Boolean(fileName || fileLink || fileType);

          if (!hasAnyFileData) {
            return acc;
          }

          if (!fileName) {
            throw new Error(`File name is required for row ${index + 1}`);
          }
          if (!fileLink) {
            throw new Error(`File Url is required for row ${index + 1}`);
          }
          if (!fileType) {
            throw new Error(`Select file type for row ${index + 1}`);
          }

          const entry: Record<string, unknown> = {
            fileName,
            fileType,
            fileLink,
          };
          if (file.id && file.id.trim() !== "") {
            entry.id = file.id;
          }
          acc.push(entry);
          return acc;
        },
        [],
      );

      if (isEditMode) {
        const payload = {
          applicationId: id,
          name: categoryName,
          price: Number(price),
          data: formattedFiles,
        };
        await API.put(`/admin/application-support/${selectedCourse}`, payload);
      } else {
        const payload = {
          name: categoryName,
          price: Number(price),
          data: formattedFiles,
        };
        await API.post(`/admin/application-support/${selectedCourse}`, payload);
      }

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

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">
          {isEditMode ? "Edit Application Support" : "Add Application Support"}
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
                  type="url"
                  placeholder="Enter URL"
                  value={file.fileLink}
                  onChange={(e) =>
                    updateFile(index, "fileLink", e.target.value)
                  }
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button onClick={addFile} className="text-blue-600 underline text-sm">
            + Add New
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pt-2 max-w-xl ml-auto w-full">
        <Button
          variant="outline"
          onClick={() => navigate("/application-support")}
        >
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

      <QuestionSuccessDialog
        open={isDialogOpen}
        onClose={() => {
          setIsDialogOpen(false);
          navigate("/application-support")
        }}
        icon={SuccessfullyIcon}
        title={isEditMode ? "Updated Successfully" : "Saved Successfully"}
      />
    </div>
  );
};

export default AddApplicationSupport;

