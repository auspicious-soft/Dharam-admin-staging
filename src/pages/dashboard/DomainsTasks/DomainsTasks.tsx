import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Module, GetDomainsResponse } from "@/components/DomainsTasks/types";
import { useNavigate } from "react-router-dom";
import { DomainsModuleSection } from "@/components/DomainsTasks/DomainsModuleSection";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import API from "@/services/api";
import { toast } from "sonner";
import { Upload } from "iconoir-react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const getSortOrder = (order?: number) =>
  typeof order === "number" && Number.isFinite(order)
    ? order
    : Number.MAX_SAFE_INTEGER;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (!isRecord(error) || !isRecord(error.response) || !isRecord(error.response.data)) {
    return fallback;
  }

  const message = error.response.data.message;
  return typeof message === "string" && message.trim() ? message : fallback;
};

type SortableDomainSectionProps = {
  module: Module;
  selectedCourse: string;
  defaultOpen: boolean;
  isDeleting: boolean;
  disabled?: boolean;
  onDeleteModule: (id: string) => void;
  onDeleteItem: (id: string) => void;
};

const SortableDomainSection = ({
  module,
  selectedCourse,
  defaultOpen,
  isDeleting,
  disabled = false,
  onDeleteModule,
  onDeleteItem,
}: SortableDomainSectionProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: module.id,
      disabled,
    });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? "opacity-80 ring-2 ring-primary_blue rounded-lg" : ""}
    >
      <DomainsModuleSection
        module={module}
        selectedCourse={selectedCourse}
        defaultOpen={defaultOpen}
        isDeleting={isDeleting}
        onDeleteModule={onDeleteModule}
        onDeleteItem={onDeleteItem}
        dragHandleProps={{
          ...attributes,
          ...listeners,
          disabled,
        }}
      />
    </div>
  );
};

const DomainsTasks = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedCourse, setSelectedCourse] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.sessionStorage.getItem("domainsTasksSelectedCourseId") || "";
  });
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [downloadingSample, setDownloadingSample] = useState(false);
  const [isReordering, setIsReordering] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );

  // ✅ API CALL
  const fetchDomains = async (courseId: string) => {
    try {
      setLoading(true);

      const res = await API.get<GetDomainsResponse>(
        `/admin/domains?courseId=${courseId}`,
      );

      const formattedData: Module[] = [...res.data.data]
        .sort((a, b) => getSortOrder(a.order) - getSortOrder(b.order))
        .map((domain) => ({
          id: domain._id,
          title: domain.domain,
          task: domain.tasks?.length || 0,
          price: domain.price,
          order: domain.order,
          items:
            domain.tasks?.map((task) => ({
              id: task._id,
              title: task.taskName,
              taskLabel: task.taskLabel,
            })) || [],
        }));

      setModules(formattedData);
    } catch (error) {
      console.error("Error fetching domains:", error);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Trigger when course changes
  useEffect(() => {
    if (selectedCourse) {
      window.sessionStorage.setItem("domainsTasksSelectedCourseId", selectedCourse);
      fetchDomains(selectedCourse);
    }
  }, [selectedCourse]);

  const handleDeleteTask = async (taskId: string) => {
    if (!taskId) return;

    try {
      setDeleting(true);
      await API.delete(`/admin/task?id=${taskId}`);
      toast.success("Task deleted successfully.");
      if (selectedCourse) {
        await fetchDomains(selectedCourse);
      }
    } catch (error) {
      console.error("Error deleting task:", error);
      toast.error("Failed to delete task.");
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteDomain = async (domainId: string) => {
    if (!domainId) return;

    try {
      setDeleting(true);
      await API.delete(`/admin/domains?id=${domainId}`);
      toast.success("Domain deleted successfully.");
      if (selectedCourse) {
        await fetchDomains(selectedCourse);
      }
    } catch (error) {
      console.error("Error deleting domain:", error);
      toast.error("Failed to delete domain.");
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadSample = async () => {
    try {
      setDownloadingSample(true);
      const response = await API.get("/admin/task-question-sample-CSV", {
        responseType: "blob",
      });

      const disposition =
        (response.headers?.["content-disposition"] as string | undefined) ||
        (response.headers?.["Content-Disposition"] as string | undefined) ||
        "";
      const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
      const filename = match?.[1] || "task-question-sample.csv";

      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading task question sample CSV:", error);
      toast.error("Failed to download sample CSV.");
    } finally {
      setDownloadingSample(false);
    }
  };

  const handleUploadClick = () => {
    if (!selectedCourse) {
      toast.error("Please select a course first.");
      return;
    }

    fileInputRef.current?.click();
  };

  const handleUploadFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";

    if (!file) return;

    const isCsv =
      file.type === "text/csv" || file.name.toLowerCase().endsWith(".csv");

    if (!isCsv) {
      toast.error("Only CSV files are allowed.");
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);

      await API.post(
        `/admin/task-question-bulk?courseId=${encodeURIComponent(selectedCourse)}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );

      toast.success("Task questions uploaded successfully.");
      await fetchDomains(selectedCourse);
    } catch (error) {
      console.error("Error uploading task question CSV:", error);
      toast.error(getApiErrorMessage(error, "Failed to upload CSV file."));
    } finally {
      setUploading(false);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id || isReordering) {
      return;
    }

    const fromId = String(active.id);
    const toId = String(over.id);
    const oldIndex = modules.findIndex((module) => module.id === fromId);
    const newIndex = modules.findIndex((module) => module.id === toId);

    if (oldIndex < 0 || newIndex < 0) {
      return;
    }

    const fromDomain = modules[oldIndex];
    const toDomain = modules[newIndex];
    const fromOrder =
      typeof fromDomain.order === "number" && Number.isFinite(fromDomain.order)
        ? fromDomain.order
        : oldIndex + 1;
    const toOrder =
      typeof toDomain.order === "number" && Number.isFinite(toDomain.order)
        ? toDomain.order
        : newIndex + 1;
    const previousModules = [...modules];

    setModules((prev) => arrayMove(prev, oldIndex, newIndex));

    try {
      setIsReordering(true);
      await API.put("/admin/domains", {
        from: {
          id: fromId,
          order: fromOrder,
        },
        to: {
          id: toId,
          order: toOrder,
        },
      });
      toast.success("Domain order updated successfully.");
      if (selectedCourse) {
        await fetchDomains(selectedCourse);
      }
    } catch (error) {
      console.error("Error updating domain order:", error);
      setModules(previousModules);
      toast.error(getApiErrorMessage(error, "Failed to update domain order."));
    } finally {
      setIsReordering(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 ">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-Black text-lg font-bold capitalize">
          Domains & Tasks
        </h2>
        <CourseSelect value={selectedCourse} onChange={setSelectedCourse} />
      </div>

      <div className="flex md:justify-end items-center flex-wrap gap-3">
        <div className="flex gap-1 md:gap-3 items-center flex-wrap">
          <Button
            variant="outline"
            className="h-[44px] flex border-paragraph text-paragraph items-center gap-1 md:gap-2 !text-xs"
            onClick={handleDownloadSample}
            disabled={downloadingSample}
          >
            {downloadingSample ? "Downloading..." : "Download Sample"}
          </Button>
          <Button
            variant="secondary"
            className="h-[44px] flex items-center gap-1 md:gap-2"
            onClick={handleUploadClick}
            disabled={uploading}
          >
            <Upload className="w-4 h-4" />
            {uploading ? "Uploading..." : "Upload File"}
          </Button>
          <Button
            variant="secondary"
            className="h-[44px] flex items-center gap-1 md:gap-2"
            onClick={() => navigate("/domains-tasks/add-domains")}
            disabled={deleting}
          >
            Add Domain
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

      {loading ? (
        <p className="text-sm text-paragraph">Loading Domains & Tasks...</p>
      ) : modules.length === 0 ? (
        <p className="text-sm text-paragraph">No Domains & Tasks found</p>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-paragraph">
            Starting drag and drop will close the task dropdowns.
          </p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={modules.map((module) => module.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col gap-2">
                {modules.map((module, index) => (
                  <SortableDomainSection
                    key={module.id}
                    module={module}
                    selectedCourse={selectedCourse}
                    defaultOpen={index === 0}
                    isDeleting={deleting}
                    disabled={deleting || isReordering}
                    onDeleteModule={handleDeleteDomain}
                    onDeleteItem={handleDeleteTask}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}
    </div>
  );
};

export default DomainsTasks;
