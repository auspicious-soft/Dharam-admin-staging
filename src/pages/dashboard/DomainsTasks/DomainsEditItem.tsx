import React, { useEffect, useState } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import SuccessfullyIcon from "@/assets/successfully-icon.png";
import DomainTaskCard from "@/components/reusableComponents/DomainTaskCard";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import API from "@/services/api";
import { toast } from "sonner";

/* ================= TYPES ================= */

interface Task {
  id: string;
  order: string;
  label: string;
  taskName: string;
  details: string;
  examples: string;
  keywords: string;
  flowDiagramUrl?: File | string;
  questionnaire: File[];
}

interface Section {
  id: string;
  tasks: Task[];
}

interface ApiTaskDetails {
  _id?: string;
  id?: string;
  order?: number | string;
  taskOrder?: number | string;
  task_order?: number | string;
  taskLabel?: string;
  task_label?: string;
  taskName?: string;
  task_name?: string;
  taskDetails?: string;
  task_details?: string;
  details?: string;
  flowDiagram?: string;
  taskExample?: string;
  task_example?: string;
  examples?: string;
  taskKeywords?: string;
  task_keywords?: string;
  keywords?: string;
  taskDiagram?: string;
  task_diagram?: string;
  [key: string]: unknown;
}

interface GetTaskResponse {
  success: boolean;
  message: string;
  data?: ApiTaskDetails | ApiTaskDetails[];
}

/* ================= COMPONENT ================= */

const DomainsEditItem = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { domainId, itemId } = useParams<{ domainId: string; itemId: string }>();
  const routeState =
    (location.state as {
      courseId?: string;
      domainName?: string;
      price?: number | string;
      order?: number | string;
    } | undefined) ?? {};

  const initialCourseId =
    searchParams.get("courseId") ||
    routeState.courseId ||
    (typeof window !== "undefined"
      ? window.sessionStorage.getItem("domainsTasksSelectedCourseId") || ""
      : "");

  const [selectedCourse, setSelectedCourse] = useState(initialCourseId);
  const [loadingTask, setLoadingTask] = useState(false);
  const [saving, setSaving] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);

  const [successOpen, setSuccessOpen] = useState(false);

  /* ================= TASK STATE (EDIT ONLY) ================= */

  const [sections, setSections] = useState<Section[]>([
    
    {
      id: "section-1",
      tasks: [
        {
          id: itemId || "task-1",
          order: "1",
          label: "Task Label",
          taskName: "Existing Task Name",
          details: "",
          examples: "",
          keywords: "",
          flowDiagramUrl: undefined,
          questionnaire: [],
        },
      ],
    },
  ]);

  const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

  const getApiErrorMessage = (error: unknown, fallback: string) => {
    if (!isRecord(error) || !isRecord(error.response) || !isRecord(error.response.data)) {
      return fallback;
    }

    const message = error.response.data.message;
    return typeof message === "string" && message.trim() ? message : fallback;
  };

  useEffect(() => {
    if (!selectedCourse || typeof window === "undefined") return;
    window.sessionStorage.setItem("domainsTasksSelectedCourseId", selectedCourse);
  }, [selectedCourse]);

  useEffect(() => {
    if (!itemId) {
      setTaskError("Task id is missing.");
      return;
    }

    const toText = (value: unknown) =>
      typeof value === "string" ? value : value == null ? "" : String(value);

    const fetchTaskDetails = async () => {
      try {
        setLoadingTask(true);
        setTaskError(null);

        const res = await API.get<GetTaskResponse>(`/admin/task?id=${itemId}`);
        const rawTask = Array.isArray(res.data?.data)
          ? res.data.data[0]
          : res.data?.data;

        if (!rawTask) {
          setTaskError("Task not found.");
          return;
        }

        const mappedTask: Task = {
          id: toText(rawTask._id ?? rawTask.id) || itemId,
          order: toText(rawTask.order ?? rawTask.taskOrder ?? rawTask.task_order) || "1",
          label: toText(rawTask.taskLabel ?? rawTask.task_label),
          taskName: toText(rawTask.taskName ?? rawTask.task_name),
          details: toText(rawTask.taskDetails ?? rawTask.task_details ?? rawTask.details),
          examples: toText(rawTask.examples ?? rawTask.taskExample ?? rawTask.task_example),
          keywords: toText(rawTask.keywords ?? rawTask.taskKeywords ?? rawTask.task_keywords),
          flowDiagramUrl:
            toText(
              rawTask.flowDiagram ?? rawTask.taskDiagram ?? rawTask.task_diagram
            ) || undefined,
          questionnaire: [],
        };

        setSections([
          {
            id: "section-1",
            tasks: [mappedTask],
          },
        ]);
      } catch (error) {
        console.error("Error fetching task:", error);
        setTaskError("Failed to fetch task data.");
      } finally {
        setLoadingTask(false);
      }
    };

    fetchTaskDetails();
  }, [itemId]);

  /* ================= HELPERS ================= */

  const updateTask = <K extends keyof Task>(
    taskId: string,
    field: K,
    value: Task[K]
  ) => {
    setSections((prev) =>
      prev.map((s) => ({
        ...s,
        tasks: s.tasks.map((t) =>
          t.id === taskId ? { ...t, [field]: value } : t
        ),
      }))
    );
  };

  const appendIfPresent = (formData: FormData, key: string, value?: string) => {
    if (typeof value === "string" && value.trim()) {
      formData.append(key, value);
    }
  };

  const handleSave = async () => {
    const task = sections[0]?.tasks[0];

    if (!selectedCourse) {
      toast.error("Please select a course.");
      return;
    }

    if (!domainId) {
      toast.error("Domain id is missing.");
      return;
    }

    if (!itemId || !task) {
      toast.error("Task id is missing.");
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData();
      formData.append("domainId", domainId);
      appendIfPresent(formData, "domain", routeState.domainName);
      appendIfPresent(formData, "price", String(routeState.price ?? ""));
      appendIfPresent(formData, "order", String(routeState.order ?? ""));
      formData.append("task_id", itemId);
      appendIfPresent(formData, "task_order", task.order);
      appendIfPresent(formData, "task_label", task.label.trim());
      appendIfPresent(formData, "task_name", task.taskName.trim());
      appendIfPresent(formData, "task_details", task.details);
      appendIfPresent(formData, "task_example", task.examples);
      appendIfPresent(formData, "task_keywords", task.keywords);

      if (task.flowDiagramUrl instanceof File) {
        formData.append("task_diagram", task.flowDiagramUrl);
      }

      task.questionnaire.forEach((file) => {
        formData.append("task_question_CSV", file);
      });

      await API.post(`/admin/domains?courseId=${selectedCourse}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setSuccessOpen(true);
    } catch (error) {
      console.error("Failed to update task:", error);
      toast.error(getApiErrorMessage(error, "Failed to update task."));
    } finally {
      setSaving(false);
    }
  };

  /* ================= UI ================= */

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">Edit Task</h2>
        <CourseSelect value={selectedCourse} onChange={setSelectedCourse} />
      </div>

      {loadingTask && (
        <p className="text-sm text-paragraph">Loading task details...</p>
      )}
      {taskError && <p className="text-sm text-red-500">{taskError}</p>}

      {sections[0].tasks.map((task) => (
        <div key={task.id}>
          <DomainTaskCard
            task={task}
            isEdit={true}
            onViewQuestionnaire={() => {
              const targetTaskId = task.id || itemId || "";
              if (!targetTaskId || !domainId) return;

              const query = selectedCourse
                ? `?courseId=${encodeURIComponent(selectedCourse)}`
                : "";

              navigate(
                `/domains-tasks/edit-domains-questions/${domainId}/${targetTaskId}${query}`,
                {
                  state: {
                    courseId: selectedCourse,
                    domainName: routeState.domainName,
                    taskName: task.taskName,
                    taskId: targetTaskId,
                  },
                }
              );
            }}
            updateTask={updateTask}
          />
        </div>
      ))}

      {/* Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pt-2 max-w-xl ml-auto w-full ">
        <Button variant="outline" onClick={() => navigate("/domains-tasks")} disabled={saving}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      {/* Success Dialog */}
      <Dialog open={successOpen} onOpenChange={setSuccessOpen}>
        <DialogContent className="max-w-2xl gap-7">
          <DialogHeader className="gap-7">
            <img
              src={SuccessfullyIcon}
              className="max-w-[80px] md:max-w-[100px] m-auto"
            />
            <DialogTitle className="text-center text-2xl text-Black md:text-3xl">
              Saved Successfully
            </DialogTitle>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={() => {
                setSuccessOpen(false);
                navigate("/domains-tasks");
              }}
              className="w-full"
            >
              Okay
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DomainsEditItem;
