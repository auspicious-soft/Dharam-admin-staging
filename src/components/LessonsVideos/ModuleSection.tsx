import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Module } from "./lessonsVideostypes";
import { contentIconMap } from "./contentIcons";
import ModuleIcon from "@/assets/module-icon.png";
import { BinMinusIn, EditPencil } from "iconoir-react";
import ConfirmDialog from "../dialogs/ConfirmDialog";
import { useNavigate } from "react-router-dom";
import { Button } from "../ui/button";
interface Props {
  module: Module;
  defaultOpen?: boolean;
  onDeleteModule?: (id: string) => void;
  onEditItem?: (id: string) => void;
  onDeleteItem?: (id: string, kind?: string) => void;
  isDeleting?: boolean;
}

export const ModuleSection = ({
  module,
  defaultOpen = false,
  onDeleteModule,
  onDeleteItem,
  isDeleting = false,
}: Props) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(defaultOpen);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "module" | "item";
    id: string;
    kind?: string;
  } | null>(null);
  const openLessonLink = (link: string) => {
    window.open(link, "_blank", "noopener,noreferrer");
  };
  const handleOpenModuleEdit = () => {
    const params = new URLSearchParams({
      courseId: module.courseId,
    });
    navigate(
      `/lessons-videos/edit-lessons-module/${module.id}?${params.toString()}`,
    );
  };

  return (
    <div className="space-y-[6px]">
      {/* Header */}
      <div className="flex items-center justify-between bg-light-blue rounded-lg pl-2 pr-4 py-2">
        <div className="flex items-center gap-[10px]">
          <img src={ModuleIcon} alt="Module icon" className="max-w-[32px]" />
          <div className="flex flex-col  gap-1">
            <button
              type="button"
              onClick={handleOpenModuleEdit}
              className="self-stretch justify-start text-black text-base font-semibold text-left hover:underline"
            >
              {module.title}
            </button>
            <p className="justify-start text-paragraph text-xs font-medium flex flex-wrap gap-1 ">
              {module.videos} &nbsp; Videos &nbsp; • &nbsp; {module.slides}{" "}
              &nbsp; Slides &nbsp; • &nbsp; {module.questions} Questions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {module.questions === 0 && (
            <Button
              onClick={() => {
                const params = new URLSearchParams({
                  courseId: module.courseId,
                  questionId: module.id,
                });
                navigate(
                  `/lessons-videos/edit-lessons-task/${module.id}?${params.toString()}`,
                );
              }}
              variant="secondary"
              className="h-[34px] text-xs"
              disabled={isDeleting}
            >
              Add Question
            </Button>
          )}
          <Button
            onClick={() => {
              setDeleteTarget({ type: "module", id: module.id });
              setConfirmDialogOpen(true);
            }}
            className="rounded-lg"
            size="icon"
            variant="destructive"
            disabled={isDeleting}
          >
            <BinMinusIn className="w-4" />
          </Button>

          <button onClick={() => setOpen(!open)} className="text-gray-600">
            {open ? <ChevronUp /> : <ChevronDown />}
          </button>
        </div>
      </div>

      {/* Content */}
      {open && (
        <div className="space-y-2 pl-2.5 px-2 bg-light-blue rounded-lg">
          {module.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between border-b border-[#dce5ed] py-2 last:border-b-0"
            >
              <div className="flex items-center gap-[10px]">
                {contentIconMap[item.type]}
                <div className="flex flex-col  gap-1">
                  {item.kind !== "question" && item.fileLink ? (
                    <button
                      type="button"
                      onClick={() => openLessonLink(item.fileLink)}
                      className="self-stretch justify-start text-paragraph text-sm font-semibold text-left hover:underline cursor-pointer"
                    >
                      {item.title}
                    </button>
                  ) : (
                    <h3 className="self-stretch justify-start text-paragraph text-sm font-semibold">
                      {item.title}
                    </h3>
                  )}
                  {item.fileType !== "PDF" && (
                    <p className="justify-start text-paragraph text-xs font-medium flex flex-wrap gap-1">
                      {item.duration}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    if (item.kind === "question") {
                      const params = new URLSearchParams({
                        courseId: module.courseId,
                        questionId: item.id,
                      });
                      navigate(
                        `/lessons-videos/edit-lessons-task/${module.id}?${params.toString()}`,
                      );
                      return;
                    }

                    const base = `/lessons-videos/edit-lessons-task/${item.id}`;
                    const params = new URLSearchParams({
                      courseId: module.courseId,
                    });
                    navigate(`${base}?${params.toString()}`);
                  }}
                  className="rounded-lg"
                  size="icon"
                >
                  <EditPencil className="w-4" />
                </Button>

                <Button
                  onClick={() => {
                    setDeleteTarget({
                      type: "item",
                      id: item.id,
                      kind: item.kind,
                    });
                    setConfirmDialogOpen(true);
                  }}
                  className="rounded-lg"
                  size="icon"
                  variant="destructive"
                >
                  <BinMinusIn className="w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={confirmDialogOpen}
        title="Delete?"
        description="Are you sure you want to delete this? This action cannot be undone."
        onCancel={() => {
          setConfirmDialogOpen(false);
          setDeleteTarget(null);
        }}
        onConfirm={async () => {
          if (deleteTarget?.type === "module") {
            await onDeleteModule?.(deleteTarget.id);
          }

          if (deleteTarget?.type === "item") {
            await onDeleteItem?.(deleteTarget.id, deleteTarget.kind);
          }

          setConfirmDialogOpen(false);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
