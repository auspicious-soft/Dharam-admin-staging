import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BinMinusIn } from "iconoir-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import SuccessfullyIcon from "@/assets/successfully-icon.png";
import DomainTaskCard from "@/components/reusableComponents/DomainTaskCard";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import API from "@/services/api";
import { AxiosError } from "axios";
import { toast } from "sonner";
import {
  downloadLessonQuestionDNDSampleCSV,
  downloadLessonQuestionFIBSampleCSV,
  downloadLessonQuestionMCQSampleCSV,
} from "@/components/LessonsVideos/lessionVideosModules";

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

interface DomainSnapshot {
  domainName: string;
  price: string;
  order: string;
}

interface TaskSnapshot {
  order: string;
  label: string;
  taskName: string;
  details: string;
  examples: string;
  keywords: string;
}

interface DomainCreateResponse {
  success: boolean;
  message: string;
  data?: {
    domain?: {
      _id?: string;
      domain?: string;
    };
  };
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
  taskExample?: string;
  task_example?: string;
  examples?: string;
  taskKeywords?: string;
  task_keywords?: string;
  keywords?: string;
  flowDiagram?: string;
  taskDiagram?: string;
  task_diagram?: string;
  [key: string]: unknown;
}

interface ApiDomainDetails {
  _id?: string;
  id?: string;
  domain?: string;
  title?: string;
  price?: number | string;
  order?: number | string;
  tasks?: ApiTaskDetails[];
}

interface GetDomainsResponse {
  success: boolean;
  message: string;
  data?: ApiDomainDetails[];
}

interface GetTaskResponse {
  success: boolean;
  message: string;
  data?: ApiTaskDetails | ApiTaskDetails[];
}

/* ================= COMPONENT ================= */

const AddEditDomain = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const routeState =
    (location.state as {
      domainName?: string;
      price?: number | string;
      order?: number | string;
      courseId?: string;
    } | undefined) ?? {};
  const initialCourseId =
    searchParams.get("courseId") ||
    routeState.courseId ||
    (typeof window !== "undefined"
      ? window.sessionStorage.getItem("domainsTasksSelectedCourseId") || ""
      : "");
  const [selectedCourse, setSelectedCourse] = useState(initialCourseId);

  /* ================= DOMAIN STATE ================= */

  const [domainName, setDomainName] = useState(() =>
    isEdit ? routeState.domainName ?? "" : ""
  );
  const [price, setPrice] = useState(() =>
    isEdit
      ? routeState.price !== undefined
        ? String(routeState.price)
        : ""
      : ""
  );
  const [domainOrder, setDomainOrder] = useState(() =>
    isEdit
      ? routeState.order !== undefined
        ? String(routeState.order)
        : ""
      : "1"
  );
  const [saving, setSaving] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [downloadingSample, setDownloadingSample] = useState(false);
  const [successOpen, setSuccessOpen] = useState(false);
  const [loadingExistingTasks, setLoadingExistingTasks] = useState(false);
  const [initialDomainSnapshot, setInitialDomainSnapshot] =
    useState<DomainSnapshot | null>(null);
  const [initialTaskSnapshots, setInitialTaskSnapshots] = useState<
    Record<string, TaskSnapshot>
  >({});

  /* ================= TASK STATE ================= */

  const [sections, setSections] = useState<Section[]>([
    {
      id: "section-1",
      tasks: isEdit
        ? []
        : [
            {
              id: "task-1",
              order: "1",
              label: "",
              taskName: "",
              details: "",
              examples: "",
              keywords: "",
              flowDiagramUrl: undefined,
              questionnaire: [],
            },
          ],
    },
  ]);

  useEffect(() => {
    if (!selectedCourse || typeof window === "undefined") return;
    window.sessionStorage.setItem("domainsTasksSelectedCourseId", selectedCourse);
  }, [selectedCourse]);

  useEffect(() => {
    if (!isEdit || !id || !selectedCourse) return;

    const toText = (value: unknown) =>
      typeof value === "string" ? value : value == null ? "" : String(value);

    const loadExistingTasks = async () => {
      try {
        setLoadingExistingTasks(true);

        const domainsRes = await API.get<GetDomainsResponse>(
          `/admin/domains?courseId=${selectedCourse}`
        );
        const allDomains = Array.isArray(domainsRes.data?.data)
          ? domainsRes.data.data
          : [];
        const rawDomain = allDomains.find((domain) => toText(domain._id ?? domain.id) === id);

        if (!rawDomain) {
          setSections([{ id: "section-1", tasks: [] }]);
          return;
        }

        const fetchedDomainName = toText(rawDomain.domain ?? rawDomain.title);
        const fetchedPrice = toText(rawDomain.price);
        const fetchedOrder = toText(rawDomain.order);

        setDomainName((prev) => prev || fetchedDomainName);
        setPrice((prev) => prev || fetchedPrice);
        setDomainOrder((prev) => prev || fetchedOrder || "1");
        setInitialDomainSnapshot({
          domainName: fetchedDomainName,
          price: fetchedPrice,
          order: fetchedOrder || "1",
        });

        const rawTasks = Array.isArray(rawDomain.tasks) ? rawDomain.tasks : [];
        if (rawTasks.length === 0) {
          setSections([{ id: "section-1", tasks: [] }]);
          return;
        }

        const tasks = await Promise.all(
          rawTasks.map(async (rawTask, index) => {
            const taskId = toText(rawTask._id ?? rawTask.id);
            let taskSource: ApiTaskDetails = rawTask;

            if (taskId) {
              try {
                const taskRes = await API.get<GetTaskResponse>(`/admin/task?id=${taskId}`);
                const detailed = Array.isArray(taskRes.data?.data)
                  ? taskRes.data.data[0]
                  : taskRes.data?.data;
                if (detailed) {
                  taskSource = detailed;
                }
              } catch (error) {
                console.error(`Failed to fetch task details for ${taskId}:`, error);
              }
            }

            return {
              id: taskId || `task-${index + 1}`,
              order:
                toText(taskSource.order ?? taskSource.taskOrder ?? taskSource.task_order) ||
                String(index + 1),
              label: toText(taskSource.taskLabel ?? taskSource.task_label),
              taskName: toText(taskSource.taskName ?? taskSource.task_name),
              details: toText(taskSource.taskDetails ?? taskSource.task_details ?? taskSource.details),
              examples: toText(
                taskSource.examples ?? taskSource.taskExample ?? taskSource.task_example
              ),
              keywords: toText(
                taskSource.keywords ?? taskSource.taskKeywords ?? taskSource.task_keywords
              ),
              flowDiagramUrl:
                toText(
                  taskSource.flowDiagram ?? taskSource.taskDiagram ?? taskSource.task_diagram
                ) || undefined,
              questionnaire: [],
            } as Task;
          })
        );

        setSections([{ id: "section-1", tasks }]);
        const taskSnapshots = tasks.reduce<Record<string, TaskSnapshot>>((acc, task) => {
          if (isPersistedTaskId(task.id)) {
            acc[task.id] = {
              order: String(task.order),
              label: task.label,
              taskName: task.taskName,
              details: task.details,
              examples: task.examples,
              keywords: task.keywords,
            };
          }
          return acc;
        }, {});
        setInitialTaskSnapshots(taskSnapshots);
      } catch (error) {
        console.error("Failed to fetch domain/tasks for edit:", error);
        toast.error("Failed to load domain tasks.");
      } finally {
        setLoadingExistingTasks(false);
      }
    };

    loadExistingTasks();
  }, [id, isEdit, selectedCourse]);

  /* ================= HELPERS ================= */

  const addTask = () => {
    setSections((prev) =>
      prev.map((s) => ({
        ...s,
        tasks: [
          ...s.tasks,
          {
            id: Date.now().toString(),
            order: String(s.tasks.length + 1),
            label: "",
            taskName: "",
            details: "",
            examples: "",
            keywords: "",
            flowDiagramUrl: undefined,
            questionnaire: [],
          },
        ],
      }))
    );
  };

  const removeTask = async (taskId: string) => {
    if (!taskId) return;

    const removeFromState = () => {
      setSections((prev) =>
        prev.map((s) => ({
          ...s,
          tasks: s.tasks.filter((t) => t.id !== taskId),
        }))
      );
      setInitialTaskSnapshots((prev) => {
        if (!prev[taskId]) return prev;
        const next = { ...prev };
        delete next[taskId];
        return next;
      });
    };

    if (!isPersistedTaskId(taskId)) {
      removeFromState();
      return;
    }

    try {
      setDeletingTaskId(taskId);
      await API.delete(`/admin/task?id=${taskId}`);
      removeFromState();
      toast.success("Task deleted successfully.");
    } catch (error) {
      console.error("Error deleting task:", error);
      toast.error("Failed to delete task.");
    } finally {
      setDeletingTaskId((current) => (current === taskId ? null : current));
    }
  };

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

  const hasRichTextContent = (value: string) =>
    value
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim().length > 0;

  const isCsvFile = (file: File) =>
    file.type === "text/csv" || file.name.toLowerCase().endsWith(".csv");
  const isPersistedTaskId = (value: string) => /^[a-f0-9]{24}$/i.test(value);
  const toPositiveIntOrDefault = (value: string, fallback: number) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : fallback;
  };
  const toNumberOrDefault = (value: string, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  const hasExistingTaskChanged = (task: Task) => {
    const initial = initialTaskSnapshots[task.id];
    if (!initial) return true;

    const orderChanged =
      toNumberOrDefault(task.order, -1) !== toNumberOrDefault(initial.order, -1);
    const contentChanged =
      task.label.trim() !== initial.label.trim() ||
      task.taskName.trim() !== initial.taskName.trim() ||
      task.details !== initial.details ||
      task.examples !== initial.examples ||
      task.keywords !== initial.keywords;
    const hasNewDiagram = task.flowDiagramUrl instanceof File;
    const hasNewQuestionnaire = task.questionnaire.length > 0;

    return orderChanged || contentChanged || hasNewDiagram || hasNewQuestionnaire;
  };

  const handleSave = async () => {
    const tasks = sections[0]?.tasks ?? [];
    const trimmedDomain = domainName.trim();
    const parsedPriceInput = Number(price);
    const parsedPrice =
      Number.isFinite(parsedPriceInput) && parsedPriceInput >= 0
        ? parsedPriceInput
        : 0;
    const parsedOrder = toPositiveIntOrDefault(domainOrder, 1);

    if (!selectedCourse) {
      toast.error("Please select a course.");
      return;
    }
    if (!trimmedDomain) {
      toast.error("Please enter domain name.");
      return;
    }
    for (let i = 0; i < tasks.length; i += 1) {
      const task = tasks[i];
      if (task.questionnaire.some((file) => !isCsvFile(file))) {
        toast.error(`Task ${i + 1}: only CSV questionnaire is allowed.`);
        return;
      }
    }

    try {
      setSaving(true);

      let currentDomainId = isEdit && id ? id : "";
      let currentDomainName = trimmedDomain;
      const appendIfPresent = (formData: FormData, key: string, value?: string) => {
        if (typeof value === "string" && value.trim()) {
          formData.append(key, value);
        }
      };
      const hasTaskContent = (task: Task) => {
        return (
          task.label.trim().length > 0 ||
          task.taskName.trim().length > 0 ||
          hasRichTextContent(task.details) ||
          hasRichTextContent(task.examples) ||
          hasRichTextContent(task.keywords) ||
          task.flowDiagramUrl instanceof File ||
          task.questionnaire.length > 0
        );
      };

      const submitDomainTask = async (formData: FormData) => {
        const res = await API.post<DomainCreateResponse>(
          `/admin/domains?courseId=${selectedCourse}`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );

        const returnedId = res.data?.data?.domain?._id;
        const returnedName = res.data?.data?.domain?.domain;

        if (returnedId) currentDomainId = returnedId;
        if (returnedName) currentDomainName = returnedName;
      };

      if (!isEdit) {
        const meaningfulTasks = tasks.filter(hasTaskContent);

        if (meaningfulTasks.length === 0) {
          const formData = new FormData();
          appendIfPresent(formData, "domainId", currentDomainId);
          appendIfPresent(formData, "domain", currentDomainName);
          formData.append("price", String(parsedPrice));
          formData.append("order", String(parsedOrder));
          await submitDomainTask(formData);
        }

        for (let i = 0; i < meaningfulTasks.length; i += 1) {
          const task = meaningfulTasks[i];
          const taskOrder = toPositiveIntOrDefault(task.order, i + 1);
          const formData = new FormData();

          appendIfPresent(formData, "domainId", currentDomainId);
          appendIfPresent(formData, "domain", currentDomainName);
          formData.append("price", String(parsedPrice));
          formData.append("order", String(parsedOrder));
          if (isPersistedTaskId(task.id)) {
            formData.append("task_id", task.id);
          }
          if (task.order.trim()) {
            formData.append("task_order", String(taskOrder));
          }
          appendIfPresent(formData, "task_label", task.label.trim());
          appendIfPresent(formData, "task_name", task.taskName.trim());
          appendIfPresent(formData, "task_details", task.details);
          appendIfPresent(formData, "task_example", task.examples);
          appendIfPresent(formData, "task_keywords", task.keywords);

          if (task.flowDiagramUrl instanceof File) {
            formData.append("task_diagram", task.flowDiagramUrl);
          }
          if (task.questionnaire.length > 0) {
            task.questionnaire.forEach((file) => {
              formData.append("task_question_CSV", file);
            });
          }

          await submitDomainTask(formData);
        }
      } else {
        const existingTasks = tasks.filter((task) => isPersistedTaskId(task.id));
        const newTasks = tasks.filter((task) => !isPersistedTaskId(task.id));

        const domainChanged =
          (initialDomainSnapshot?.domainName || "").trim() !== trimmedDomain ||
          toNumberOrDefault(initialDomainSnapshot?.price || "", -1) !== parsedPrice ||
          toNumberOrDefault(initialDomainSnapshot?.order || "", -1) !== parsedOrder;

        const changedExistingTasks = existingTasks.filter(
          (task) => hasExistingTaskChanged(task) && hasTaskContent(task)
        );
        const updateTasks = [...changedExistingTasks];

        if (domainChanged && updateTasks.length === 0 && existingTasks.length > 0) {
          updateTasks.push(existingTasks[0]);
        }

        const meaningfulNewTasks = newTasks.filter(hasTaskContent);

        if (updateTasks.length === 0 && meaningfulNewTasks.length === 0 && !domainChanged) {
          toast.info("No changes to save.");
          return;
        }

        if (domainChanged && updateTasks.length === 0 && meaningfulNewTasks.length === 0) {
          const formData = new FormData();
          appendIfPresent(formData, "domainId", currentDomainId);
          appendIfPresent(formData, "domain", currentDomainName);
          formData.append("price", String(parsedPrice));
          formData.append("order", String(parsedOrder));
          await submitDomainTask(formData);
        }

        for (let i = 0; i < updateTasks.length; i += 1) {
          const task = updateTasks[i];
          const taskOrder = toPositiveIntOrDefault(task.order, i + 1);
          const formData = new FormData();

          appendIfPresent(formData, "domainId", currentDomainId);
          appendIfPresent(formData, "domain", currentDomainName);
          formData.append("price", String(parsedPrice));
          formData.append("order", String(parsedOrder));
          formData.append("task_id", task.id);
          if (task.order.trim()) {
            formData.append("task_order", String(taskOrder));
          }
          appendIfPresent(formData, "task_label", task.label.trim());
          appendIfPresent(formData, "task_name", task.taskName.trim());
          appendIfPresent(formData, "task_details", task.details);
          appendIfPresent(formData, "task_example", task.examples);
          appendIfPresent(formData, "task_keywords", task.keywords);

          if (task.flowDiagramUrl instanceof File) {
            formData.append("task_diagram", task.flowDiagramUrl);
          }
          if (task.questionnaire.length > 0) {
            task.questionnaire.forEach((file) => {
              formData.append("task_question_CSV", file);
            });
          }

          await submitDomainTask(formData);
        }

        for (let i = 0; i < meaningfulNewTasks.length; i += 1) {
          const task = meaningfulNewTasks[i];
          const taskOrder = toPositiveIntOrDefault(task.order, i + 1);
          const formData = new FormData();

          appendIfPresent(formData, "domainId", currentDomainId);
          appendIfPresent(formData, "domain", currentDomainName);
          formData.append("price", String(parsedPrice));
          formData.append("order", String(parsedOrder));
          if (task.order.trim()) {
            formData.append("task_order", String(taskOrder));
          }
          appendIfPresent(formData, "task_label", task.label.trim());
          appendIfPresent(formData, "task_name", task.taskName.trim());
          appendIfPresent(formData, "task_details", task.details);
          appendIfPresent(formData, "task_example", task.examples);
          appendIfPresent(formData, "task_keywords", task.keywords);

          if (task.flowDiagramUrl instanceof File) {
            formData.append("task_diagram", task.flowDiagramUrl);
          }
          if (task.questionnaire.length > 0) {
            task.questionnaire.forEach((file) => {
              formData.append("task_question_CSV", file);
            });
          }

          await submitDomainTask(formData);
        }
      }

      setSuccessOpen(true);
    } catch (error: unknown) {
      console.error("Failed to save domain/tasks:", error);
      const err = error as AxiosError<{ message?: string }>;
      toast.error(err.response?.data?.message || "Failed to save domain/tasks.");
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadSample = async () => {
    try {
      setDownloadingSample(true);

      const [mcq, fib, dnd] = await Promise.all([
        downloadLessonQuestionMCQSampleCSV(),
        downloadLessonQuestionFIBSampleCSV(),
        downloadLessonQuestionDNDSampleCSV(),
      ]);

      const triggerDownload = (blob: Blob, filename: string) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      };

      triggerDownload(mcq.blob, mcq.filename);
      triggerDownload(fib.blob, fib.filename);
      triggerDownload(dnd.blob, dnd.filename);

      toast.success("Sample CSV files downloaded successfully.");
    } catch (error) {
      console.error("Failed to download lesson question sample CSV files:", error);
      toast.error("Failed to download sample CSV files.");
    } finally {
      setDownloadingSample(false);
    }
  };

  /* ================= UI ================= */

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex justify-between flex-wrap gap-4 ">
        <h2 className="text-2xl font-bold">
          {isEdit ? "Edit Domain" : "Add Domain"}
        </h2>
        <CourseSelect value={selectedCourse} onChange={setSelectedCourse} />
      </div>

      {/* Domain Inputs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label>Domain Name</Label>
          <Input
            placeholder="Name of Domain"
            value={domainName}
            onChange={(e) => setDomainName(e.target.value)}
            required
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label>Price</Label>
          <Input
            type="number"
            placeholder="Enter Price"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            min="0"
          />
        </div>
        {/* <div className="flex flex-col gap-2">
          <Label>Domain Order</Label>
          <Input
            type="number"
            placeholder="Enter Order"
            value={domainOrder}
            onChange={(e) => setDomainOrder(e.target.value)}
            min="1"
            required
          />
        </div> */}
      </div>

      {/* Tasks */}
      {isEdit && loadingExistingTasks && (
        <p className="text-sm text-paragraph">Loading existing tasks...</p>
      )}
      {isEdit && !loadingExistingTasks && sections[0].tasks.length === 0 && (
        <p className="text-sm text-paragraph">No tasks found for this domain.</p>
      )}
      {sections[0].tasks.map((task, index) => (
        <div key={task.id}>
          <div className="flex flex-wrap gap-3 items-center justify-between mb-2">
            <div className="justify-start text-paragraph text-sm font-normal ">
              Task {index + 1}
            </div>
            {sections[0].tasks.length > 1 && (
              <Button
                size="sm"
                className=" !bg-[#f50927] rounded-md text-white transition-colors !p-[7.50px] !text-xs !max-w-[90px]"
                onClick={() => void removeTask(task.id)}
                disabled={saving || deletingTaskId === task.id}
              >
                <BinMinusIn className="w-4 h-4 mr-1" />
                {deletingTaskId === task.id ? "Removing..." : "Remove"}
              </Button>
            )}
          </div>

          <DomainTaskCard
            task={task}
            isEdit={isEdit}
            onViewQuestionnaire={
              isEdit && id && task.id && isPersistedTaskId(task.id)
                ? () => {
                    const query = selectedCourse
                      ? `?courseId=${encodeURIComponent(selectedCourse)}`
                      : "";
                    navigate(
                      `/domains-tasks/edit-domains-questions/${id}/${task.id}${query}`,
                      {
                        state: {
                          courseId: selectedCourse,
                          domainName,
                          taskName: task.taskName,
                          taskId: task.id,
                        },
                      }
                    );
                  }
                : undefined
            }
            onDownloadSample={handleDownloadSample}
            downloadingSample={downloadingSample}
            updateTask={updateTask}
          />
        </div>
      ))}

      {/* Add Task */}
      <div className="flex justify-end">
        <Button
          variant="secondary"
          className="h-[44px] flex items-center gap-1 md:gap-2"
          onClick={addTask}
        >
          Add New Task
        </Button>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pt-2 max-w-xl ml-auto w-full ">
        <Button
          variant="outline"
          disabled={saving}
          onClick={() => navigate("/domains-tasks")}
        >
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
             <VisuallyHidden>
                        <DialogDescription></DialogDescription>
                      </VisuallyHidden>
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

export default AddEditDomain;
