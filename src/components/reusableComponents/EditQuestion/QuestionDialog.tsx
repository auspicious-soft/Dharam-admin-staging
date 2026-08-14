"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import EditQuestionIcon from "@/assets/edit-question-icon.png";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { BinMinusIn } from "iconoir-react";
import FileUploadInput from "../FileUploadInput";
import {
  createSingleQuestion,
  type UpdateSingleQuestionPayload,
  updateSingleQuestion,
  uploadQuestionImage,
} from "@/components/LessonsVideos/lessionVideosModules";

/* ---------------- TYPES ---------------- */

type QuestionType = "mcq" | "drag" | "fill";

type MCQOption = {
  id: number;
  text: string;
  isCorrect: boolean;
};

type DragMatch = {
  left: string;
  right: string;
};

type FillOption = {
  id: number;
  text: string;
  blankIndex: number;
};

type Question = {
  id: number;
  backendId?: string;
  question: string;
  type: QuestionType;
  image?: string | null;
  options?: MCQOption[];
  matches?: DragMatch[];
  fillOptions?: FillOption[]; // ✅ FIX
  explanation: string;
};

type QuestionDialogProps = {
  mode: "add" | "edit";
  question?: Question;
  children: React.ReactNode;
  courseId?: string;
  domainName?: string;
  practiceExamId?: string;
  moduleId?: string;
  taskId?: string;
  requireSingleCorrectMcq?: boolean;
  onSuccess?: () => void;
};

/* ---------------- COMPONENT ---------------- */

const QuestionDialog = ({
  mode,
  question,
  children,
  courseId,
  domainName,
  practiceExamId,
  moduleId,
  taskId,
  requireSingleCorrectMcq = false,
  onSuccess,
}: QuestionDialogProps) => {
  const isEdit = mode === "edit";
  const getDefaultMcqOptions = (): MCQOption[] => [
    { id: 1, text: "", isCorrect: false },
    { id: 2, text: "", isCorrect: false },
  ];
  const getDefaultDragMatches = (): DragMatch[] => [
    { left: "", right: "" },
    { left: "", right: "" },
  ];
  const getDefaultFillOptions = (): FillOption[] => [
    { id: 1, text: "", blankIndex: 0 },
    { id: 2, text: "", blankIndex: 0 },
  ];

  /* ---------------- STATE ---------------- */

  const [questionText, setQuestionText] = React.useState(
    question?.question || ""
  );
  const normalizedPreviewQuestion = questionText
    .replace(/#blank#/gi, "BLANK")
    .replace(/\bblank\b/gi, "BLANK");

  const blankCount = Math.max(
    (normalizedPreviewQuestion.match(/\bBLANK\b/g) || []).length,
    0
  );

  const [imageFile, setImageFile] = React.useState<File | null>(null);

  const [explanationText, setExplanationText] = React.useState(
    question?.explanation || ""
  );

  const [questionType, setQuestionType] = React.useState<QuestionType | "">(
    question?.type || ""
  );

  const [options, setOptions] = React.useState<MCQOption[]>(
    question?.options || getDefaultMcqOptions()
  );

  const addOption = () => {
    setOptions((prev) => [
      ...prev,
      {
        id: Date.now(),
        text: "",
        isCorrect: false,
      },
    ]);
  };

  const removeOption = (id: number) => {
    setOptions((prev) => prev.filter((opt) => opt.id !== id));
  };

  const [matches, setMatches] = React.useState<DragMatch[]>(
    question?.matches || getDefaultDragMatches()
  );
  const addMatch = () => {
    setMatches((prev) => [...prev, { left: "", right: "" }]);
  };

  const removeMatch = (index: number) => {
    setMatches((prev) => prev.filter((_, i) => i !== index));
  };

  const [fillOptions, setFillOptions] = React.useState<FillOption[]>(
    question?.fillOptions || getDefaultFillOptions()
  );

  const addFillOption = () => {
    setFillOptions((prev) => [
      ...prev,
      {
        id: Date.now(),
        text: "",
        blankIndex: 0,
      },
    ]);
  };

  const removeFillOption = (id: number) => {
    setFillOptions((prev) => prev.filter((o) => o.id !== id));
  };

  /* ---------------- SUBMIT ---------------- */

  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState(false);

  const resetAddForm = React.useCallback(() => {
    setQuestionText("");
    setExplanationText("");
    setQuestionType("");
    setImageFile(null);
    setOptions(getDefaultMcqOptions());
    setMatches(getDefaultDragMatches());
    setFillOptions(getDefaultFillOptions());
    setError(null);
  }, []);

  React.useEffect(() => {
    if (!open) {
      return;
    }

    if (!isEdit) {
      resetAddForm();
      return;
    }

    setQuestionText(question?.question || "");
    setExplanationText(question?.explanation || "");
    setQuestionType(question?.type || "");
    setImageFile(null);
    setOptions(question?.options || getDefaultMcqOptions());
    setMatches(question?.matches || getDefaultDragMatches());
    setFillOptions(question?.fillOptions || getDefaultFillOptions());
    setError(null);
  }, [open, isEdit, question, resetAddForm]);

  const handleSubmit = async () => {
    setError(null);
    if (!questionType) {
      setError("Please select a question type.");
      return;
    }
    if (!questionText.trim()) {
      setError("Question is required.");
      return;
    }
    if (!explanationText.trim()) {
      setError("Explanation is required.");
      return;
    }
    if (isEdit && !question?.backendId) {
      setError("Question id is missing.");
      return;
    }
    if (!isEdit && !courseId) {
      setError("Course is required.");
      return;
    }
    if (!isEdit && !domainName && !moduleId && !taskId) {
      setError("Domain name or task/module is required.");
      return;
    }

    const normalizedQuestion = normalizedPreviewQuestion.trim();
    const normalizedExplanation = explanationText.trim();
    try {
      setSaving(true);
      const imageUrl = imageFile
        ? await uploadQuestionImage(imageFile)
        : question?.image ?? undefined;

      let payload: UpdateSingleQuestionPayload | null = null;

      if (questionType === "fill") {
        const hasExplicitBlanks = blankCount > 0;
        const normalizedRaw = fillOptions.map((o) => ({
          answer: o.text.trim(),
          correctOrder: Math.max(0, Number(o.blankIndex) || 0),
        }));
        const seenOrders = new Set<number>();
        const normalized = normalizedRaw.map((o) => {
          if (!hasExplicitBlanks) {
            return o;
          }

          if (o.correctOrder < 1 || o.correctOrder > blankCount) {
            return {
              ...o,
              correctOrder: 0,
            };
          }

          if (seenOrders.has(o.correctOrder)) {
            return {
              ...o,
              correctOrder: 0,
            };
          }

          seenOrders.add(o.correctOrder);
          return o;
        });

        if (normalized.some((o) => o.answer.length === 0)) {
          setError("Please fill all fill-in-the-blank answers.");
          return;
        }

        if (normalized.length < 2) {
          setError("Please add at least two fill-in-the-blank answers.");
          return;
        }

        if (hasExplicitBlanks) {
          const mappedToBlanks = normalized.filter((o) => o.correctOrder > 0);

          if (mappedToBlanks.length === 0) {
            setError("Please map at least one answer to a blank.");
            return;
          }

          const uniqueOrders = new Set(mappedToBlanks.map((o) => o.correctOrder));
          if (uniqueOrders.size !== mappedToBlanks.length) {
            setError("Each fill answer must be mapped to a unique blank.");
            return;
          }
        }

        const cleanedBase = normalized.map((o) => ({
          correctOrder: hasExplicitBlanks
            ? o.correctOrder > 0
              ? Math.min(Math.max(1, o.correctOrder), blankCount)
              : 0
            : o.correctOrder,
          answer: o.answer,
        }));

        const cleaned = cleanedBase;
        const positiveOrders = cleaned
          .map((o) => o.correctOrder)
          .filter((order) => order > 0);

        payload = {
          question: normalizedQuestion,
          type: "FIB",
          fib: cleaned,
          image: imageUrl,
          maxSelection:
            hasExplicitBlanks
              ? blankCount
              : positiveOrders.length > 0
                ? Math.max(...positiveOrders)
                : 1,
          explaination: normalizedExplanation,
        };
      }

      if (questionType === "mcq") {
        const normalized = options.map((o) => ({
          text: o.text.trim(),
          isCorrect: o.isCorrect,
        }));

        if (normalized.some((o) => o.text.length === 0)) {
          setError("Please fill all MCQ options.");
          return;
        }

        const cleaned = normalized;
        const correctCount = cleaned.filter((o) => o.isCorrect).length;

        if (cleaned.length < 2) {
          setError("Please add at least two MCQ options.");
          return;
        }

        if (requireSingleCorrectMcq && correctCount !== 1) {
          setError("Please choose exactly one correct answer.");
          return;
        }

        if (!requireSingleCorrectMcq && correctCount < 1) {
          setError("Please choose at least one correct answer.");
          return;
        }

        const maxSelection = Math.max(
          1,
          correctCount
        );

        payload = {
          question: normalizedQuestion,
          type: "MCQ",
          mcq: cleaned,
          image: imageUrl,
          maxSelection,
          explaination: normalizedExplanation,
        };
      }

      if (questionType === "drag") {
        const normalized = matches.map((m) => ({
          left: m.left.trim(),
          right: m.right.trim(),
        }));

        const hasPartialRow = normalized.some(
          (m) =>
            (m.left.length > 0 && m.right.length === 0) ||
            (m.left.length === 0 && m.right.length > 0),
        );
        if (hasPartialRow) {
          setError("Please complete both sides for each drag and drop row.");
          return;
        }

        const cleaned = normalized.filter(
          (m) => m.left.length > 0 && m.right.length > 0,
        );
        if (cleaned.length < 2) {
          setError("Please add at least two drag and drop pairs.");
          return;
        }

        const toOptionId = (index: number) =>
          index < 26 ? String.fromCharCode(97 + index) : `opt${index + 1}`;
        const pairs = cleaned.map((m, i) => ({
          leftId: String(i + 1),
          leftText: m.left.trim(),
          rightId: toOptionId(i),
        }));
        const optionsPayload = cleaned.map((m, i) => ({
          id: toOptionId(i),
          text: m.right.trim(),
        }));

        payload = {
          question: normalizedQuestion,
          type: "DND",
          dnd: { pairs, options: optionsPayload },
          image: imageUrl,
          maxSelection: Math.max(1, cleaned.length),
          explaination: normalizedExplanation,
        };
      }

      if (!payload) {
        setError("Please select a valid question type.");
        return;
      }

      if (isEdit) {
        await updateSingleQuestion(question!.backendId!, payload, {
          courseId,
          domainName,
          moduleId,
          taskId,
        });
      } else {
        const createContext = domainName
          ? { domainName }
          : taskId
            ? { taskId }
            : { moduleId: moduleId! };

        await createSingleQuestion({
          courseId: courseId!,
          ...(practiceExamId ? { practiceExamId } : {}),
          ...createContext,
          ...payload,
        });
        resetAddForm();
      }

      setOpen(false);
      onSuccess?.();
    } catch (e) {
      console.error(
        isEdit ? "Failed to update question:" : "Failed to add question:",
        e
      );
      setError(isEdit ? "Failed to update question." : "Failed to add question.");
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- UI ---------------- */

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className="max-w-3xl gap-4">
        <DialogHeader className="mb-5">
          <img
            src={EditQuestionIcon}
            alt="Edit Question icon"
            className="max-w-[80px] md:max-w-[100px] m-auto"
          />
          <DialogTitle className="text-black font-bold text-2xl md:text-3xl leading-[32px] md:leading-[46px] text-center !mt-3">
            {isEdit ? "Edit Question" : "Add New Question"}
          </DialogTitle>
          <DialogDescription className="text-center">
            Type in the option you want to display in the question.
          </DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-red-500">{error}</p>}

        {/* Question Type */}
        <Select
          value={questionType}
          onValueChange={(v) => setQuestionType(v as QuestionType)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select Question Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="mcq">Multiple Choice Question</SelectItem>
            <SelectItem value="drag">Drag & Drop</SelectItem>
            <SelectItem value="fill">Fill in the blanks</SelectItem>
          </SelectContent>
        </Select>

        {/* Question */}
        <Textarea
          className="rounded-2xl"
          placeholder="Enter question"
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          rows={3}
        />
        {questionType === "fill" && (
          <p className="text-xs text-paragraph">
            Tip: Write <b>blank</b> in the question where you want answer blanks.
            Example: <b>React is developed by blank</b>.
          </p>
        )}
        <div className="space-y-2">
          <Label>Upload Image</Label>
          <FileUploadInput
            placeholder="Select"
            accept="image/*"
            maxImageSizeMB={2}
            onFileChange={(file) => {
              setImageFile(file);
            }}
          />
  
        </div>
        {/* ---------- MCQ ---------- */}
        {questionType === "mcq" && (
          <div className="space-y-2">
            <Label>Options</Label>

            {options.map((opt, index) => (
              <div key={opt.id} className="flex items-center gap-3">
                {/* Checkbox */}
                <input
                  type="checkbox"
                  className="accent-black size-5"
                  checked={opt.isCorrect}
                  onChange={() =>
                    setOptions((prev) =>
                      prev.map((o) =>
                        o.id === opt.id ? { ...o, isCorrect: !o.isCorrect } : o
                      )
                    )
                  }
                />

                {/* Input */}
                <Input
                  placeholder={`Option ${index + 1}`}
                  value={opt.text}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((o) =>
                        o.id === opt.id ? { ...o, text: e.target.value } : o
                      )
                    )
                  }
                />

                {/* Delete (only after 4 options) */}
                {options.length > 2 && index >= 2 && (
                  <Button
                    type="button"
                    onClick={() => removeOption(opt.id)}
                    className="rounded-lg"
                    size="icon"
                    variant="destructive"
                  >
                    <BinMinusIn className="w-4" />
                  </Button>
                )}
              </div>
            ))}

            {/* Add New */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addOption}
                className="text-primary_blue text-sm font-normal ml-auto"
              >
                + Add New
              </button>
            </div>
          </div>
        )}

        {/* ---------- DRAG & DROP ---------- */}
        {questionType === "drag" && (
          <div className="space-y-3">
            <Label>Drag & Drop Options</Label>

            {matches.map((pair, index) => (
              <div key={index} className="grid grid-cols-2 gap-3 items-center">
                <Input
                  placeholder="Type your text here"
                  value={pair.left}
                  onChange={(e) => {
                    const updated = [...matches];
                    updated[index].left = e.target.value;
                    setMatches(updated);
                  }}
                />

                <div className="flex gap-2 items-center">
                  <Input
                    placeholder="Type text to be matched"
                    value={pair.right}
                    onChange={(e) => {
                      const updated = [...matches];
                      updated[index].right = e.target.value;
                      setMatches(updated);
                    }}
                  />

                  {/* Delete (only after 4) */}

                  {matches.length > 2 && index >= 2 && (
                    <Button
                      type="button"
                      onClick={() => removeMatch(index)}
                      className="rounded-lg"
                      size="icon"
                      variant="destructive"
                    >
                      <BinMinusIn className="w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}

            {/* Add New */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addMatch}
                className="text-primary_blue text-sm font-medium mt-2"
              >
                + Add New
              </button>
            </div>
          </div>
        )}

        {/* ---------- FILL IN THE BLANK ---------- */}
        {questionType === "fill" && (
          <div className="space-y-3">
            <Label>Options</Label>

            {fillOptions.map((opt, index) => (
              <div key={opt.id} className="flex items-center gap-3">
                {/* Blank selector */}
                <select
                  className="h-10 rounded-full border px-3 text-sm"
                  value={opt.blankIndex}
                  onChange={(e) => {
                    const nextOrder = Number(e.target.value);
                    setFillOptions((prev) =>
                      prev.map((o) => {
                        if (o.id === opt.id) {
                          return { ...o, blankIndex: nextOrder };
                        }

                        if (nextOrder > 0 && o.blankIndex === nextOrder) {
                          return { ...o, blankIndex: 0 };
                        }

                        return o;
                      }),
                    );
                  }}
                >
                  <option value={0}>0</option>
                  {Array.from({ length: Math.max(0, blankCount) })
                    .map((_, i) => i + 1)
                    .filter((order) => {
                      if (order === opt.blankIndex) {
                        return true;
                      }

                      return !fillOptions.some(
                        (item) =>
                          item.id !== opt.id && item.blankIndex === order,
                      );
                    })
                    .map((order) => (
                      <option key={order} value={order}>
                        #{order}
                      </option>
                    ))}
                </select>

                {/* Answer input */}
                <Input
                  placeholder="Answer"
                  value={opt.text}
                  onChange={(e) =>
                    setFillOptions((prev) =>
                      prev.map((o) =>
                        o.id === opt.id ? { ...o, text: e.target.value } : o
                      )
                    )
                  }
                />

                {/* Delete (after 4 only) */}
                {fillOptions.length > 2 && index >= 2 && (
                  <Button
                    type="button"
                    onClick={() => removeFillOption(opt.id)}
                    className="rounded-lg"
                    size="icon"
                    variant="destructive"
                  >
                    <BinMinusIn className="w-4" />
                  </Button>
                )}
              </div>
            ))}

            {/* Add new */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addFillOption}
                className="text-primary_blue text-sm font-medium mt-2"
              >
                + Add New
              </button>
            </div>
            <p className="text-xs text-paragraph">
              Selected order (starting from 1) is sent as <b>correctOrder</b>.
            </p>
          </div>
        )}

        {/* Explanation */}
        <div className="space-y-2">
          <Label>Explanation</Label>
          <Textarea
            className="rounded-2xl"
            placeholder="Explain the correct answer"
            value={explanationText}
            onChange={(e) => setExplanationText(e.target.value)}
            rows={3}
          />
        </div>

        <DialogFooter className="grid grid-cols-2 gap-2 pt-4">
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button type="submit" onClick={handleSubmit}>
            {saving
              ? "Saving..."
              : isEdit
                ? "Update Question"
                : "Add Question"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default QuestionDialog;
