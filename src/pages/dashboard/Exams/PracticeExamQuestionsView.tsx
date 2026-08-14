import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import SuccessfullyIcon from "@/assets/successfully-icon.png";
import QuestionsField, {
  Question,
} from "@/components/reusableComponents/EditQuestion/QuestionsField";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import QuestionSuccessDialog from "@/components/dialogs/QuestionSuccessDialog";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import API from "@/services/api";
import { Loader2 } from "lucide-react";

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
  id?: string;
  domainName?: string;
  question?: string;
  questionText?: string;
  type?: string;
  image?: string | null;
  maxSelection?: number | string;
  maxSelections?: number | string;
  explaination?: string;
  explanation?: string;
  mcq?: ApiQuestionOption[];
  options?: ApiQuestionOption[];
  dnd?: {
    options?: ApiQuestionDndOption[];
    pairs?: ApiQuestionDndPair[];
  };
  matches?: ApiQuestionDndPair[];
  fib?: ApiQuestionFibOption[];
  fillOptions?: ApiQuestionFibOption[];
  questionData?: ApiQuestionItem;
}

interface ExamQuestionsResponse {
  success: boolean;
  message: string;
  data?: {
    data?: ApiQuestionItem[];
    questions?: ApiQuestionItem[];
    pagination?: ApiPagination;
  } | ApiQuestionItem[];
}

interface ApiPagination {
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

type ExamQuestionsPayloadObject = {
  data?: ApiQuestionItem[];
  questions?: ApiQuestionItem[];
  pagination?: ApiPagination;
};

const DEFAULT_COURSE_ID = "69d897fb6574a81e50f10381";
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

const PracticeExamQuestionsView = () => {
  const navigate = useNavigate();
  const { examId } = useParams<{ examId: string }>();
  const [searchParams] = useSearchParams();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(
    searchParams.get("courseId") || DEFAULT_COURSE_ID
  );
  const [currentPage, setCurrentPage] = useState(DEFAULT_PAGE);
  const [pagination, setPagination] = useState<ApiPagination | null>(null);
  const [questionLoading, setQuestionLoading] = useState(false);
  const [questionError, setQuestionError] = useState<string | null>(null);
  const [questionsData, setQuestionsData] = useState<Question[]>([]);
  const resolvedPracticeExamId = useMemo(() => {
    if (!examId) return "";
    try {
      return decodeURIComponent(examId);
    } catch {
      return examId;
    }
  }, [examId]);

  const resolvedDomainName = useMemo(() => {
    const fromQuery = searchParams.get("domainName");
    if (fromQuery && fromQuery.trim()) return fromQuery.trim();
    const fromExamName = searchParams.get("examName");
    if (fromExamName && fromExamName.trim()) return fromExamName.trim();
    if (!examId) return "";
    try {
      return decodeURIComponent(examId);
    } catch {
      return examId;
    }
  }, [examId, searchParams]);

  const mapApiQuestionsToUI = (items: ApiQuestionItem[]): Question[] => {
    return items.map((item, index) => {
      const q = item.questionData ?? item;
      const normalizedType = String(q.type ?? "").toUpperCase();
      const type =
        normalizedType === "MCQ"
          ? "mcq"
          : normalizedType === "DND"
            ? "drag"
            : "fill";

      const maxSel = Math.max(0, Number(q.maxSelection ?? q.maxSelections ?? 0));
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
          : Array.isArray(q.options) && q.options.length > 0
            ? q.options.map((opt: ApiQuestionOption, i: number) => ({
                id: i + 1,
                text: opt.text ?? "",
                isCorrect: Boolean(opt.isCorrect),
              }))
          : undefined;

      if (
        mcqOptions &&
        !mcqOptions.some((o: { isCorrect: boolean }) => o.isCorrect)
      ) {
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
        (q.dnd?.pairs ?? q.matches ?? []).map((pair: ApiQuestionDndPair) => ({
          left: pair.leftText ?? "",
          right: dndOptionsMap.get(pair.rightId ?? "") || pair.rightId || "",
        }));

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
          : Array.isArray(q.fillOptions) && q.fillOptions.length > 0
            ? q.fillOptions.map((opt: ApiQuestionFibOption, i: number) => ({
                id: i + 1,
                text: opt.answer ?? "",
                blankIndex: 0,
                isCorrect: false,
              }))
          : undefined;

      return {
        id: index + 1,
        backendId: q._id ?? q.id ?? item._id ?? item.id,
        domainName: q.domainName ?? item.domainName ?? resolvedDomainName,
        question: q.question ?? q.questionText ?? "",
        type,
        image: q.image ?? null,
        options: mcqOptions,
        matches: dndMatches.length > 0 ? dndMatches : undefined,
        fillOptions: fibOptions,
        maxSelections: Number(q.maxSelection ?? q.maxSelections ?? 1),
        explanation: q.explaination ?? q.explanation ?? "",
      } as Question;
    });
  };

  const loadQuestions = useCallback(async () => {
    if (!resolvedPracticeExamId) {
      setQuestionsData([]);
      setQuestionError("Practice exam id is missing.");
      return;
    }

    try {
      setQuestionLoading(true);
      setQuestionError(null);

      const res = await API.get<ExamQuestionsResponse>(
        "/admin/exam-questions",
        {
          params: {
            practiceExamId: resolvedPracticeExamId,
            page: currentPage,
            limit: DEFAULT_LIMIT,
          },
        }
      );

      const payload = res.data?.data;
      const payloadObject: ExamQuestionsPayloadObject | null =
        payload && !Array.isArray(payload)
          ? (payload as ExamQuestionsPayloadObject)
          : null;

      const apiList = Array.isArray(payload)
        ? payload
        : Array.isArray(payloadObject?.data)
          ? payloadObject.data
          : Array.isArray(payloadObject?.questions)
            ? payloadObject.questions
            : [];
      const apiPagination = payloadObject?.pagination ?? null;
      setPagination(apiPagination);

      const totalPages = Number(apiPagination?.totalPages ?? 1);
      if (totalPages > 0 && currentPage > totalPages) {
        setCurrentPage(totalPages);
        return;
      }

      setQuestionsData(mapApiQuestionsToUI(apiList));
    } catch (error) {
      setQuestionsData([]);
      setPagination(null);
      setQuestionError("Failed to fetch questions.");
      console.error("Failed to fetch practice exam questions:", error);
    } finally {
      setQuestionLoading(false);
    }
  }, [currentPage, resolvedPracticeExamId]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    setCurrentPage(DEFAULT_PAGE);
  }, [resolvedPracticeExamId]);

  const handleCourseChange = (courseId: string) => {
    setSelectedCourse(courseId);
    setCurrentPage(DEFAULT_PAGE);
  };

  const handleSaveChanges = () => {
    setIsDialogOpen(true);
  };

  return (
    <div className="flex flex-col gap-5 ">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">Edit Questions</h2>
        <CourseSelect value={selectedCourse} onChange={handleCourseChange} />
      </div>

      <div className="flex flex-col p-4 bg-blue-50 rounded-[20px] gap-4">
        {questionLoading && questionsData.length === 0 ? (
          <div className="min-h-[220px] flex items-center justify-center gap-2 text-sm text-muted-foreground rounded-xl border border-border bg-background">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading exam questions...</span>
          </div>
        ) : null}
        {questionError && <p className="text-sm text-red-500">{questionError}</p>}

        {!questionLoading || questionsData.length > 0 ? (
          <QuestionsField
            questions={questionsData}
            courseId={selectedCourse}
            domainName={resolvedDomainName}
            practiceExamId={resolvedPracticeExamId}
            onAdded={loadQuestions}
            showUploadCsvButton={false}
          />
        ) : null}

        {!questionLoading && pagination && Number(pagination.totalPages || 0) > 1 && (
          <div className="flex justify-center gap-3 mt-2 items-center">
            <Button
              size="sm"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={questionLoading || currentPage <= 1}
            >
              Previous
            </Button>

            <span className="text-sm">
              Page {currentPage} of {pagination.totalPages}
            </span>

            <Button
              size="sm"
              onClick={() =>
                setCurrentPage((prev) =>
                  Math.min(Number(pagination.totalPages || prev), prev + 1)
                )
              }
              disabled={
                questionLoading ||
                currentPage >= Number(pagination.totalPages || currentPage)
              }
            >
              Next
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pt-2 max-w-xl ml-auto w-full ">
        <Button variant="outline" onClick={() => navigate("/exams")}>
          Cancel
        </Button>
        <Button type="submit" className="w-full" onClick={handleSaveChanges}>
          Save Changes
        </Button>
      </div>

      <QuestionSuccessDialog
        open={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        icon={SuccessfullyIcon}
        title="Saved Successfully"
      />
    </div>
  );
};

export default PracticeExamQuestionsView;
