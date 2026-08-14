import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import SuccessfullyIcon from "@/assets/successfully-icon.png";
import QuestionsField, {
  Question,
} from "@/components/reusableComponents/EditQuestion/QuestionsField";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import QuestionSuccessDialog from "@/components/dialogs/QuestionSuccessDialog";
import { useParams, useSearchParams } from "react-router-dom";
import API from "@/services/api";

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

interface QuestionsByDomainResponse {
  success: boolean;
  message: string;
  data?: {
    data?: ApiQuestionItem[];
    pagination?: ApiPagination;
  };
}

interface ApiPagination {
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

const DEFAULT_COURSE_ID = "69d897fb6574a81e50f10381";
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

const QuestionsView = () => {
  const { id } = useParams<{ id: string }>();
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
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const domainName = useMemo(() => {
    if (!id) return "";
    try {
      return decodeURIComponent(id);
    } catch {
      return id;
    }
  }, [id]);

  const mapApiQuestionsToUI = (items: ApiQuestionItem[]): Question[] => {
    return items.map((q, index) => {
      const type = q.type === "MCQ" ? "mcq" : q.type === "DND" ? "drag" : "fill";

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

  const loadQuestionsByDomain = useCallback(async () => {
    if (!domainName) {
      setQuestionsData([]);
      setQuestionError("Domain name is missing.");
      return;
    }

    try {
      setQuestionLoading(true);
      setQuestionError(null);

      const res = await API.get<QuestionsByDomainResponse>(
        "/admin/questionsByDomain",
        {
          params: {
            courseId: selectedCourse || DEFAULT_COURSE_ID,
            domainName,
            page: currentPage,
            limit: DEFAULT_LIMIT,
            ...(debouncedSearch.trim()
              ? { search: debouncedSearch.trim() }
              : {}),
          },
        }
      );

      const apiList = Array.isArray(res.data?.data?.data) ? res.data.data.data : [];
      const apiPagination = res.data?.data?.pagination ?? null;
      setPagination(apiPagination);

      const totalPages = Number(apiPagination?.totalPages ?? 1);
      if (totalPages > 0 && currentPage > totalPages) {
        setCurrentPage(totalPages);
        return;
      }

      setQuestionsData(mapApiQuestionsToUI(apiList));
      console.log("GET /admin/questionsByDomain response:", res.data);
    } catch (error) {
      setQuestionsData([]);
      setPagination(null);
      setQuestionError("Failed to fetch questions by domain.");
      console.error("Failed to fetch /admin/questionsByDomain:", error);
    } finally {
      setQuestionLoading(false);
    }
  }, [currentPage, debouncedSearch, domainName, selectedCourse]);

  useEffect(() => {
    loadQuestionsByDomain();
  }, [loadQuestionsByDomain]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [search]);

  useEffect(() => {
    setCurrentPage(DEFAULT_PAGE);
  }, [domainName]);

  const handleCourseChange = (courseId: string) => {
    setSelectedCourse(courseId);
    setCurrentPage(DEFAULT_PAGE);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(DEFAULT_PAGE);
  };

  const handleSaveChanges = () => {
    // Here you can add your save logic
    // For now, we'll just open the success dialog
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
  };
  return (
    <div className="flex flex-col gap-5 ">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">Edit Questions</h2>
        <CourseSelect value={selectedCourse} onChange={handleCourseChange} />
      </div>

      {/* Upload Files Section */}
      <div className="flex flex-col p-4 bg-blue-50 rounded-[20px] gap-4">
        {questionLoading && (
          <p className="text-sm text-muted-foreground">
            Loading questions by domain...
          </p>
        )}
        {questionError && <p className="text-sm text-red-500">{questionError}</p>}

        <QuestionsField
          questions={questionsData}
          courseId={selectedCourse}
          domainName={domainName}
          onAdded={loadQuestionsByDomain}
          showUploadCsvButton={false}
          searchValue={search}
          onSearchChange={handleSearchChange}
        />

        {pagination && Number(pagination.totalPages || 0) > 1 && (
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
      {/* <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pt-2 max-w-xl ml-auto w-full ">
        <Button variant="outline">Cancel</Button>
        <Button type="submit" className="w-full" onClick={handleSaveChanges}>
          Save Changes
        </Button>
      </div> */}
      {/* Success Dialog */}
      <QuestionSuccessDialog
        open={isDialogOpen}
        onClose={handleDialogClose}
        icon={SuccessfullyIcon}
        title="Saved Successfully"
      />
    </div>
  );
};

export default QuestionsView;
