import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useParams, useSearchParams } from "react-router-dom";
import QuestionsField, {
  Question,
} from "@/components/reusableComponents/EditQuestion/QuestionsField";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import API from "@/services/api";
import { toast } from "sonner";

interface ApiTaskQuestionsResponse {
  success: boolean;
  message: string;
  data?: unknown;
}

interface ApiQuestionOption {
  text?: string;
  isCorrect?: boolean;
  correctOrder?: number | string;
}

interface ApiQuestionDndOption {
  id?: string;
  text?: string;
}

interface ApiQuestionDndPair {
  leftText?: string;
  rightId?: string;
}

interface ApiQuestionFibOption {
  answer?: string;
  correctOrder?: number | string;
}

interface ApiQuestionItem {
  _id?: string;
  question?: string;
  type?: string;
  image?: string | null;
  maxSelection?: number | string;
  explaination?: string;
  mcq?: ApiQuestionOption[];
  dnd?: {
    options?: ApiQuestionDndOption[];
    pairs?: ApiQuestionDndPair[];
  };
  fib?: ApiQuestionFibOption[];
}

interface ApiTaskQuestionsDataObject {
  questions?: ApiQuestionItem[];
  taskName?: string;
}

const EditDomainsQuestions = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { domainId, taskId } = useParams<{ domainId: string; taskId: string }>();
  const routeState =
    (location.state as {
      courseId?: string;
      taskId?: string;
      title?: string;
      domainName?: string;
      taskName?: string;
    } | undefined) ?? {};
  const incomingTaskId = taskId || routeState.taskId || "";
  const [selectedCourse, setSelectedCourse] = useState(
    () =>
      searchParams.get("courseId") ||
      routeState.courseId ||
      (typeof window !== "undefined"
        ? window.sessionStorage.getItem("domainsTasksSelectedCourseId") || ""
        : "")
  );
  const [taskName, setTaskName] = useState(routeState.taskName || routeState.title || "");
  const [questionLoading, setQuestionLoading] = useState(false);
  const [questionError, setQuestionError] = useState<string | null>(null);
  const [questionsData, setQuestionsData] = useState<Question[]>([]);

  const mapApiQuestionsToUI = (items: ApiQuestionItem[]): Question[] => {
    return items.map((q, index) => {
      const type =
        q.type === "MCQ" ? "mcq" : q.type === "DND" ? "drag" : "fill";

      const maxSel = Math.max(0, Number(q.maxSelection ?? 0));
      const mcqOptions =
        Array.isArray(q.mcq) && q.mcq.length > 0
          ? q.mcq.map((opt: ApiQuestionOption, i: number) => {
              const correctOrder =
                typeof opt.correctOrder === "number"
                  ? opt.correctOrder
                  : typeof opt.correctOrder === "string"
                    ? Number(opt.correctOrder)
                    : null;
              const isCorrect =
                typeof correctOrder === "number" && !Number.isNaN(correctOrder)
                  ? correctOrder >= 0 && correctOrder < maxSel
                  : Boolean(opt.isCorrect);

              return {
                id: i + 1,
                text: opt.text ?? "",
                isCorrect,
              };
            })
          : undefined;

      if (mcqOptions && !mcqOptions.some((o: { isCorrect: boolean }) => o.isCorrect)) {
        const count = maxSel;
        for (let i = 0; i < mcqOptions.length; i += 1) {
          mcqOptions[i].isCorrect = i < count;
        }
      }

      const dndOptionsMap = new Map<string, string>();
      if (q.dnd?.options) {
        q.dnd.options.forEach((opt: ApiQuestionDndOption) => {
          dndOptionsMap.set(opt.id ?? "", opt.text ?? "");
        });
      }

      const dndMatches =
        q.dnd?.pairs?.map((pair: ApiQuestionDndPair) => ({
          left: pair.leftText ?? "",
          right: dndOptionsMap.get(pair.rightId ?? "") || pair.rightId || "",
        })) ?? [];

      const fibOptions =
        Array.isArray(q.fib) && q.fib.length > 0
          ? q.fib.map((opt: ApiQuestionFibOption, i: number) => {
              const correctOrder =
                typeof opt.correctOrder === "number"
                  ? opt.correctOrder
                  : typeof opt.correctOrder === "string"
                    ? Number(opt.correctOrder)
                    : null;
              const isCorrect =
                typeof correctOrder === "number" && !Number.isNaN(correctOrder)
                  ? correctOrder >= 1 && correctOrder <= maxSel
                  : false;

              return {
                id: i + 1,
                text: opt.answer ?? "",
                blankIndex:
                  typeof correctOrder === "number" && !Number.isNaN(correctOrder)
                    ? Math.max(0, correctOrder)
                    : 0,
                isCorrect,
              };
            })
          : undefined;

      return {
        id: index + 1,
        backendId: q._id,
        question: q.question ?? "",
        type,
        image: q.image ?? null,
        options: mcqOptions,
        matches: dndMatches.length > 0 ? dndMatches : undefined,
        fillOptions: fibOptions,
        maxSelections: Number(q.maxSelection ?? 1),
        explanation: q.explaination ?? "",
      } as Question;
    });
  };

  const loadQuestions = useCallback(async () => {
    if (!incomingTaskId) {
      setQuestionError("Task id is missing.");
      setQuestionsData([]);
      return;
    }

    try {
      setQuestionLoading(true);
      setQuestionError(null);

      const res = await API.get<ApiTaskQuestionsResponse>(
        `/admin/task-questions?taskId=${incomingTaskId}`
      );

      const raw = res.data?.data as
        | ApiQuestionItem[]
        | ApiTaskQuestionsDataObject
        | undefined;
      const apiList = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.questions)
          ? raw.questions
          : [];

      if (raw && !Array.isArray(raw) && typeof raw.taskName === "string") {
        const fetchedTaskName = raw.taskName;
        setTaskName((prev) => prev || fetchedTaskName || "");
      }

      setQuestionsData(mapApiQuestionsToUI(apiList));
    } catch (error) {
      console.error("Error fetching task questions:", error);
      setQuestionError("Failed to fetch task questions.");
    } finally {
      setQuestionLoading(false);
    }
  }, [incomingTaskId]);

  const uploadTaskQuestionCsv = async (file: File) => {
    if (!selectedCourse) {
      toast.error("Please select a course.");
      throw new Error("Course id is missing.");
    }

    if (!domainId) {
      toast.error("Domain id is missing.");
      throw new Error("Domain id is missing.");
    }

    if (!incomingTaskId) {
      toast.error("Task id is missing.");
      throw new Error("Task id is missing.");
    }

    const formData = new FormData();
    formData.append("domainId", domainId);
    formData.append("task_id", incomingTaskId);
    formData.append("task_question_CSV", file);

    await API.post(`/admin/domains?courseId=${selectedCourse}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
  };

  useEffect(() => {
    if (!selectedCourse || typeof window === "undefined") return;
    window.sessionStorage.setItem("domainsTasksSelectedCourseId", selectedCourse);
  }, [selectedCourse]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    if (!selectedCourse && routeState.courseId) {
      setSelectedCourse(routeState.courseId);
    }
  }, [routeState.courseId, selectedCourse]);

  useEffect(() => {
    if (!searchParams.get("courseId")) return;
    const next = searchParams.get("courseId") || "";
    if (next && next !== selectedCourse) {
      setSelectedCourse(next);
    }
  }, [searchParams, selectedCourse]);

  return (
    <div className="flex flex-col gap-5 ">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">Edit Questions</h2>
        <CourseSelect value={selectedCourse} onChange={setSelectedCourse} />
      </div>

      <div className="flex flex-col p-4 bg-blue-50 rounded-[20px] gap-4">
        {questionLoading && (
          <p className="text-sm text-muted-foreground">Loading task questions...</p>
        )}
        {questionError && (
          <p className="text-sm text-red-500">{questionError}</p>
        )}

        <QuestionsField
          questions={questionsData}
          courseId={selectedCourse}
          taskId={incomingTaskId}
          onAdded={loadQuestions}
          onUploadCsv={uploadTaskQuestionCsv}
          showUploadCsvButton
          readonlyDomainName={routeState.domainName}
          readonlyTaskName={taskName}
        />
      </div>
    </div>
  );
};

export default EditDomainsQuestions;
