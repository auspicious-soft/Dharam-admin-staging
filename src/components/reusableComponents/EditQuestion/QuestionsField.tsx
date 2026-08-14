import {
  BinMinusIn,
  EditPencil,
  InfoCircle,
  NavArrowDown,
  NavArrowUp,
  Upload,
} from "iconoir-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import ConfirmDialog from "@/components/dialogs/ConfirmDialog";
import TableSearch from "@/components/reusableComponents/TableSearch";
import QuestionDialog from "./QuestionDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import QuestionViewImageDialog from "./QuestionViewImageDialog";
import {
  deleteSingleQuestion,
  uploadLessonQuestionSampleCSV,
} from "@/components/LessonsVideos/lessionVideosModules";
import { toast } from "sonner";

/* ================= TYPES ================= */

export type QuestionType = "mcq" | "drag" | "fill";

export type Option = {
  id: number;
  text: string;
  isCorrect: boolean;
};

export type FillOption = {
  [x: string]: unknown;
  id: number;
  text: string;
  blankIndex: number;
};

export type DragMatch = {
  left: string;
  right: string;
};

export type Question = {
  id: number;
  backendId?: string;
  domainName?: string;
  question: string;
  type: QuestionType;
  image?: string | null;
  options?: Option[];
  matches?: DragMatch[];
  fillOptions?: FillOption[];
  maxSelections: number;
  explanation: string;
};

/* ================= DATA ================= */

const defaultQuestionsData: Question[] = [
  {
    id: 1,
    type: "mcq",
    question: "Which are JavaScript frameworks?",
    options: [
      { id: 1, text: "React", isCorrect: true },
      { id: 2, text: "Angular", isCorrect: true },
      { id: 3, text: "HTML", isCorrect: false },
      { id: 4, text: "CSS", isCorrect: false },
    ],
    maxSelections: 2,
    explanation: "React and Angular are JS frameworks/componentsraries.",
  },
  {
    id: 2,
    type: "drag",
    question: "Match the following",
    matches: [
      { left: "React", right: "Library" },
      { left: "Angular", right: "Framework" },
      { left: "Vue", right: "Framework" },
    ],
    maxSelections: 3,
    explanation: "Correct mapping of technologies.",
  },
  {
    id: 3,
    type: "fill",
    question: "React is developed by ____",
    fillOptions: [
      { id: 1, text: "Google", blankIndex: 0 },
      { id: 2, text: "Facebook", blankIndex: 0 },
      { id: 3, text: "Microsoft", blankIndex: 0 },
      { id: 4, text: "Amazon", blankIndex: 0 },
    ],
    maxSelections: 1,
    explanation: "React was created by Facebook.",
  },
];

/* ================= COMPONENT ================= */

type QuestionsFieldProps = {
  questions?: Question[];
  courseId?: string;
  domainName?: string;
  practiceExamId?: string;
  moduleId?: string;
  taskId?: string;
  onAdded?: () => void;
  onUploadCsv?: (file: File) => Promise<void>;
  showImageAction?: boolean;
  showUploadCsvButton?: boolean;
  requireSingleCorrectMcq?: boolean;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  readonlyDomainName?: string;
  readonlyTaskName?: string;
};

const QuestionsField = ({
  questions,
  courseId,
  domainName,
  practiceExamId,
  moduleId,
  taskId,
  onAdded,
  onUploadCsv,
  showImageAction = true,
  showUploadCsvButton = true,
  requireSingleCorrectMcq = false,
  searchValue,
  onSearchChange,
  readonlyDomainName,
  readonlyTaskName,
}: QuestionsFieldProps) => {
  const allQuestions = questions !== undefined ? questions : defaultQuestionsData;
  const [localSearch, setLocalSearch] = useState("");
  const [uploadingCsv, setUploadingCsv] = useState(false);
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const search = searchValue ?? localSearch;
  const handleSearchChange = onSearchChange ?? setLocalSearch;

  const filteredQuestions = useMemo(() => {
    if (searchValue !== undefined) return allQuestions;

    const query = search.trim().toLowerCase();
    if (!query) return allQuestions;

    return allQuestions.filter((q) => {
      const plainQuestion = q.question.replace(/<[^>]*>/g, "").toLowerCase();
      return (
        plainQuestion.includes(query) ||
        q.type.toLowerCase().includes(query)
      );
    });
  }, [allQuestions, search, searchValue]);

  const [openQuestion, setOpenQuestion] = useState<number | null>(
    filteredQuestions[0]?.id ?? null
  );
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  useEffect(() => {
    setOpenQuestion((prev) => {
      if (filteredQuestions.length === 0) return null;
      return filteredQuestions.some((q) => q.id === prev)
        ? prev
        : filteredQuestions[0].id;
    });
  }, [filteredQuestions]);

  const handleCsvChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    const isCsv =
      file.type === "text/csv" || file.name.toLowerCase().endsWith(".csv");
    if (!isCsv) {
      toast.error("Only CSV files are allowed.");
      return;
    }

    if (!onUploadCsv && (!courseId || !moduleId)) {
      toast.error("Course or module context is missing.");
      return;
    }

    try {
      setUploadingCsv(true);
      if (onUploadCsv) {
        await onUploadCsv(file);
      } else {
        if (!courseId || !moduleId) {
          toast.error("Course or module context is missing.");
          return;
        }

        await uploadLessonQuestionSampleCSV(courseId, moduleId, file);
      }
      toast.success("Question CSV uploaded successfully.");
      onAdded?.();
    } catch (error) {
      console.error("Failed to upload question CSV:", error);
      toast.error("Failed to upload question CSV.");
    } finally {
      setUploadingCsv(false);
    }
  };

  return (
    <div className="p-4 lg:p-5 bg-white rounded-[10px] flex flex-col gap-6">
      {/* Header */}
      <div className="flex justify-end gap-3 flex-wrap">
        <TableSearch value={search} onChange={handleSearchChange} />
        {showUploadCsvButton && (
          <>
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleCsvChange}
            />
            <Button
              variant="secondary"
              className="h-[44px] flex items-center gap-2"
              onClick={() => csvInputRef.current?.click()}
              disabled={uploadingCsv}
            >
              <Upload className="w-4 h-4" />
              {uploadingCsv ? "Uploading..." : "Upload Question CSV"}
            </Button>
          </>
        )}
        <QuestionDialog
          mode="add"
          courseId={courseId}
          domainName={domainName}
          practiceExamId={practiceExamId}
          moduleId={moduleId}
          taskId={taskId}
          requireSingleCorrectMcq={requireSingleCorrectMcq}
          onSuccess={onAdded}
        >
          <Button variant="secondary" className="h-[44px]">
            Add New Question
          </Button>
        </QuestionDialog>
      </div>

      {(readonlyDomainName || readonlyTaskName) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <Label>Domain Name</Label>
            <Input value={readonlyDomainName ?? ""} readOnly className="bg-[#F5F7FA]" />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Task Name</Label>
            <textarea
              value={readonlyTaskName ?? ""}
              readOnly
              rows={2}
              className="min-h-[44px] max-h-[88px] resize-none overflow-y-auto rounded-md border border-input bg-[#F5F7FA] px-3 py-2 text-sm shadow-sm outline-none"
            />
          </div>
        </div>
      )}

      {/* Questions */}
      {filteredQuestions.length === 0 && (
        <p className="text-sm text-paragraph">No questions found.</p>
      )}
      <div className="space-y-6">
        {filteredQuestions.map((q, index) => {
          const isOpen = openQuestion === q.id;

          return (
            <div
              key={q.backendId ?? q.id}
              className="border border-[#556378]/50 p-4 rounded-lg flex flex-col gap-4"
            >
              {/* Header */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <h3 className="text-paragraph text-bas font-medium">
                    Q{index + 1}
                  </h3>
                  <span className="text-[10px] uppercase tracking-wide px-2 py-[2px] rounded-full bg-[#eef3f7] text-paragraph">
                    {q.type === "mcq" ? "MCQ" : q.type === "drag" ? "DND" : "FIB"}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button className="px-4 py-1 bg-black text-white rounded-full text-xs flex items-center gap-2">
                        <InfoCircle /> Show Instructions
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Question instructions</p>
                    </TooltipContent>
                  </Tooltip>

                  {/* Edit */}
                  <QuestionDialog
                    mode="edit"
                    question={q}
                    courseId={courseId}
                    domainName={q.domainName ?? domainName}
                    moduleId={moduleId}
                    taskId={taskId}
                    requireSingleCorrectMcq={requireSingleCorrectMcq}
                    onSuccess={onAdded}
                  >
                    <Button
                      variant="outline"
                      size="icon"
                      className="!p-0 w-[30px] h-[30px] flex items-center justify-center rounded-lg"
                    >
                      <EditPencil />
                    </Button>
                  </QuestionDialog>

                  {/* Delete */}
                  <Button
                    onClick={() => {
                      setDeleteTarget(q.backendId ?? null);
                      setConfirmDialogOpen(true);
                    }}
                    className="rounded-lg"
                    size="icon"
                    variant="destructive"
                  >
                    <BinMinusIn className="w-4" />
                  </Button>

                  {/* Toggle */}
                  <button onClick={() => setOpenQuestion(isOpen ? null : q.id)}>
                    {isOpen ? (
                      <NavArrowUp className="size-4" />
                    ) : (
                      <NavArrowDown className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Question */}
              <p className="self-stretch justify-start text-paragraph text-sm lg:text-base font-medium ">
                {q.question}
              </p>

              <div className="flex items-center justify-between">
                <span className="py-[7px] px-3 lg:px-4 bg-white rounded-[99px] outline outline-1 outline-offset-[-1px] outline-paragraph inline-flex items-center justify-start text-paragraph text-xs font-medium">
                  Max Selections: {q.maxSelections}{" "}
                </span>
                {showImageAction && <QuestionViewImageDialog imageUrl={q.image} />}
              </div>

              {/* ===== DETAILS ===== */}
              {isOpen && (
                <div className="space-y-2">
                  {q.type === "mcq" && q.options && (
                    <>
                      {/* OPTIONS */}
                      {q.options.map((opt, i) => (
                        <div
                          key={opt.id}
                          className="flex items-center gap-3 px-4 py-[13px] bg-[#f0f8ff] rounded-[10px]"
                        >
                          <input
                            type="checkbox"
                            className="accent-black size-4"
                            checked={opt.isCorrect}
                            readOnly
                          />
                          <span className="text-sm font-medium">
                            {String.fromCharCode(65 + i)}. {opt.text}
                          </span>
                        </div>
                      ))}

                      {/* CORRECT ANSWER */}
                      <div className="!mt-7 px-4 py-2 bg-[#d2ffc9] rounded-lg inline-flex justify-center items-center gap-2.5 text-Desc-464646 text-sm font-medium">
                        Correct Answer:{" "}
                        {q.options
                          .map((opt, i) =>
                            opt.isCorrect ? String.fromCharCode(65 + i) : null
                          )
                          .filter(Boolean)
                          .join(", ")}
                      </div>
                    </>
                  )}

                  {/* DRAG */}
                  {q.type === "drag" &&
                    q.matches?.map((m, i) => (
                      <div
                        key={i}
                        className="grid grid-cols-2 bg-blue-50 p-2 rounded-lg"
                      >
                        <span>{m.left}</span>
                        <span className="text-right">{m.right}</span>
                      </div>
                    ))}

                  {/* FILL */}
                  {q.type === "fill" && (
                    <div className="space-y-2">
                      {q.fillOptions
                        ?.filter((o) => o.isCorrect)
                        .map((o) => (
                          <div
                            key={o.id}
                            className="!mt-3 px-4 py-2 bg-[#d2ffc9] rounded-lg inline-flex justify-center items-center gap-2.5 text-Desc-464646 text-sm font-medium"
                          >
                            Correct Answer: <b>{o.text}</b>
                          </div>
                        ))}
                    </div>
                  )}

                  {/* Explanation */}
                  {q.explanation && (
                    <p className="text-sm !mt-7">
                      <b>Explanation:</b> {q.explanation}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Confirm Delete */}
      <ConfirmDialog
        open={confirmDialogOpen}
        title="Delete Question?"
        description="This action cannot be undone."
        onCancel={() => setConfirmDialogOpen(false)}
        onConfirm={async () => {
          if (!deleteTarget) {
            toast.error("Question id is missing.");
            setConfirmDialogOpen(false);
            return;
          }

          try {
            await deleteSingleQuestion(deleteTarget, {
              courseId,
              domainName,
              moduleId,
              taskId,
            });
            toast.success("Question deleted successfully.");
            setConfirmDialogOpen(false);
            setDeleteTarget(null);
            onAdded?.();
          } catch (error) {
            console.error("Failed to delete question:", error);
            toast.error("Failed to delete question.");
          }
        }}
      />
    </div>
  );
};

export default QuestionsField;
