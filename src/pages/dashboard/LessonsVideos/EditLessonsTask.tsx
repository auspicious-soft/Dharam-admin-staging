import React, { useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import SuccessfullyIcon from "@/assets/successfully-icon.png";
import ErrorIcon from "@/assets/successfully-icon.png"; // swap with your real error icon
import VideoSlideField from "@/components/reusableComponents/EditQuestion/VideoSlideField";
import QuestionsField, {
  Question,
} from "@/components/reusableComponents/EditQuestion/QuestionsField";
import QuestionSuccessDialog from "@/components/dialogs/QuestionSuccessDialog";
import { useLesson } from "@/components/LessonsVideos/editLession/Uselesson";
import { LessonData } from "@/components/LessonsVideos/editLession/Lessonservice";
import { Select, SelectTrigger } from "@/components/ui/select";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import { lessionVideosModules } from "@/components/LessonsVideos/lessionVideosModules";
import { fetchLessonQuestions } from "@/components/LessonsVideos/lessionVideosModules";

const isPdfUrl = (value: string): boolean => {
  const urlWithoutQuery = value.trim().split("#")[0].split("?")[0];

  try {
    return decodeURIComponent(urlWithoutQuery).toLowerCase().endsWith(".pdf");
  } catch {
    return urlWithoutQuery.toLowerCase().endsWith(".pdf");
  }
};

const EditLessonsTask = () => {
  const navigate = useNavigate();
  const { itemId } = useParams<{ itemId: string }>();
  const [searchParams] = useSearchParams();
  const questionId = searchParams.get("questionId") || "";
  const courseId = searchParams.get("courseId") || "";
  const isQuestionItem = Boolean(questionId);
  const moduleIdForQuestions = questionId || itemId || "";
  const { lesson, loading, saving, error, saveLesson } = useLesson(
    isQuestionItem ? undefined : itemId,
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Fields managed at this level
  const [module, setModule] = useState("");
  const [price, setPrice] = useState("");
  const [moduleLoading, setModuleLoading] = useState(false);
  const [moduleLoadError, setModuleLoadError] = useState<string | null>(null);
  const [questionLoading, setQuestionLoading] = useState(false);
  const [questionError, setQuestionError] = useState<string | null>(null);
  const [saveValidationError, setSaveValidationError] = useState<string | null>(null);
  const [questionsData, setQuestionsData] = useState<Question[]>([]);

  const mapApiQuestionsToUI = (items: any[]): Question[] => {
    return items.map((q, index) => {
      const type =
        q.type === "MCQ" ? "mcq" : q.type === "DND" ? "drag" : "fill";

      const maxSel = Math.max(0, Number(q.maxSelection ?? 0));
      const mcqOptions =
        Array.isArray(q.mcq) && q.mcq.length > 0
          ? q.mcq.map((opt: any, i: number) => {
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
                text: opt.text,
                isCorrect,
              };
            })
          : undefined;

      if (mcqOptions && !mcqOptions.some((o) => o.isCorrect)) {
        const count = maxSel;
        for (let i = 0; i < mcqOptions.length; i += 1) {
          mcqOptions[i].isCorrect = i < count;
        }
      }

      const dndOptionsMap = new Map<string, string>();
      if (q.dnd?.options) {
        q.dnd.options.forEach((opt: any) => {
          dndOptionsMap.set(opt.id, opt.text);
        });
      }

      const dndMatches =
        q.dnd?.pairs?.map((pair: any) => ({
          left: pair.leftText,
          right: dndOptionsMap.get(pair.rightId) || pair.rightId,
        })) ?? [];

      const fibOptions =
        Array.isArray(q.fib) && q.fib.length > 0
          ? q.fib.map((opt: any, i: number) => {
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
                text: opt.answer,
                blankIndex:
                  typeof correctOrder === "number" &&
                  !Number.isNaN(correctOrder)
                    ? Math.max(0, correctOrder)
                    : 0,
                isCorrect,
              };
            })
          : undefined;

      return {
        id: index + 1,
        backendId: q._id,
        question: q.question,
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

  // Only tracks changes coming UP from VideoSlideField
  const [slideData, setSlideData] = useState<Partial<LessonData>>({});

  // Populate module & price once lesson loads
  useEffect(() => {
    if (!lesson) return;
    setModule(lesson.module ?? "");
    setPrice(lesson.price !== undefined ? String(lesson.price) : "");
  }, [lesson]);

  useEffect(() => {
    if (!isQuestionItem || !courseId || !moduleIdForQuestions) return;

    const loadModule = async () => {
      try {
        setModuleLoading(true);
        setModuleLoadError(null);
        const res = await lessionVideosModules(courseId);
        const found = res.data.find((m) => m._id === moduleIdForQuestions);
        if (!found) {
          setModuleLoadError("Module not found.");
          return;
        }
        setModule(found.module ?? "");
        setPrice(found.price !== undefined ? String(found.price) : "");
      } catch (err) {
        console.error("Error fetching module data:", err);
        setModuleLoadError("Failed to fetch module data.");
      } finally {
        setModuleLoading(false);
      }
    };

    loadModule();
  }, [isQuestionItem, courseId, moduleIdForQuestions]);

  useEffect(() => {
    if (!isQuestionItem || !moduleIdForQuestions) return;

    const loadQuestions = async () => {
      try {
        setQuestionLoading(true);
        setQuestionError(null);
        const data = await fetchLessonQuestions(moduleIdForQuestions);
        const apiList = Array.isArray(data?.data) ? data.data : [];
        setQuestionsData(mapApiQuestionsToUI(apiList));
        console.log("Lesson questions response:", data);
      } catch (err) {
        console.error("Error fetching lesson questions:", err);
        setQuestionError("Failed to fetch questions.");
      } finally {
        setQuestionLoading(false);
      }
    };

    loadQuestions();
  }, [isQuestionItem, moduleIdForQuestions]);

  const refreshQuestions = async () => {
    if (!isQuestionItem || !moduleIdForQuestions) return;
    try {
      setQuestionLoading(true);
      setQuestionError(null);
      const data = await fetchLessonQuestions(moduleIdForQuestions);
      const apiList = Array.isArray(data?.data) ? data.data : [];
      setQuestionsData(mapApiQuestionsToUI(apiList));
    } catch (err) {
      console.error("Error fetching lesson questions:", err);
      setQuestionError("Failed to fetch questions.");
    } finally {
      setQuestionLoading(false);
    }
  };

  const handleSuccessDialogClose = () => {
    setIsDialogOpen(false);
    if (saveSuccess) {
      navigate("/lessons-videos");
    }
  };

  const handleSaveChanges = async () => {
    if (!lesson) return;
    setSaveValidationError(null);

    const payload = {
      id: lesson._id,
      module: module.trim() || lesson.module,
      price: price ? Number(price) : lesson.price,
      moduleIntroduction:
        slideData.moduleIntroduction ?? lesson.moduleIntroduction,
      lessonName: slideData.lessonName ?? lesson.lessonName,
      fileName: slideData.fileName ?? lesson.fileName,
      fileType: slideData.fileType ?? lesson.fileType,
      fileLink: slideData.fileLink ?? lesson.fileLink,
      duration: slideData.duration ?? lesson.duration ?? "",
      order: slideData.order ?? lesson.order,
    };

    if (payload.fileType === "PDF") {
      payload.duration = "";
    }

    const requiresFileLink =
      payload.fileType === "PDF" ||
      payload.fileType === "VIDEO" ||
      payload.fileType === "Video";

    if (requiresFileLink && !payload.fileLink.trim()) {
      setSaveValidationError(
        payload.fileType === "PDF"
          ? "Please enter PDF URL before saving."
          : "Please enter video URL before saving.",
      );
      return;
    }

    if (payload.fileType === "PDF" && !isPdfUrl(payload.fileLink)) {
      setSaveValidationError("PDF URL must point to a .pdf file.");
      return;
    }

    console.log("Payload:", payload);

    const success = await saveLesson(payload);

    setSaveSuccess(success);
    setIsDialogOpen(true);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">
          {isQuestionItem ? "Edit Question" : "Edit Module"}
        </h2>

        {isQuestionItem && courseId ? (
          <CourseSelect value={courseId} onChange={() => undefined} disabled />
        ) : (
          <Select disabled>
            <SelectTrigger className="bg-[#E9E9E9] cursor-default border-paragraph text-paragraph text-xs max-w-72 w-full gap-6 py-[14px] text-left">
              {lesson?.module || module || "Module Name"}
            </SelectTrigger>
          </Select>
        )}
      </div>

      {(loading || moduleLoading || questionLoading) && (
        <p className="text-sm text-muted-foreground">
          {isQuestionItem
            ? "Loading module and question data..."
            : "Loading lesson data..."}
        </p>
      )}

      {moduleLoadError && (
        <p className="text-sm text-red-500">{moduleLoadError}</p>
      )}
      {questionError && <p className="text-sm text-red-500">{questionError}</p>}
      {saveValidationError && (
        <p className="text-sm text-red-500">{saveValidationError}</p>
      )}

      <div className="flex flex-col p-4 bg-blue-50 rounded-[20px] gap-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 w-full">
          <Input
            type="text"
            placeholder="Name of Module"
            value={module}
            onChange={(e) => setModule(e.target.value)}
            disabled={isQuestionItem}
          />
          <Input
            type="text"
            placeholder="Enter Price"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            disabled={isQuestionItem}
          />
        </div>

        {!isQuestionItem && (
          <>
            {/*
              KEY FIX: pass `lesson` (the stable API response) as initialData,
              NOT `slideData` (which changes on every keystroke and caused the
              useEffect re-init loop inside VideoSlideField).
            */}
            <VideoSlideField
              initialData={lesson ?? undefined}
              onChange={(updated) => {
                setSaveValidationError(null);
                setSlideData((prev) => ({ ...prev, ...updated }));
              }}
            />
          </>
        )}

        {isQuestionItem && (
          <QuestionsField
            questions={questionsData}
            courseId={courseId}
            moduleId={moduleIdForQuestions}
            onAdded={refreshQuestions}
            showUploadCsvButton={false}
          />
        )}
      </div>

      {!isQuestionItem && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pt-2 max-w-xl ml-auto w-full">
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => navigate("/lessons-videos")}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            className="w-full"
            onClick={handleSaveChanges}
            disabled={saving || loading}
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      )}

      <QuestionSuccessDialog
        open={isDialogOpen}
        onClose={handleSuccessDialogClose}
        icon={saveSuccess ? SuccessfullyIcon : ErrorIcon}
        title={
          saveSuccess
            ? "Saved Successfully"
            : (error ?? "Failed to save lesson.")
        }
      />
    </div>
  );
};

export default EditLessonsTask;
