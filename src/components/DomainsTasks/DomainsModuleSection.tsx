import { type ButtonHTMLAttributes, useEffect, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Module } from "./types";
import DomainModuleIcon from "@/assets/domain-module-icon.png";
import DomainQuestionIcon from "@/assets/domain-question-icon.png";
import { BinMinusIn, EditPencil } from "iconoir-react";
import ConfirmDialog from "../dialogs/ConfirmDialog";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../ui/button";
interface Props {
  module: Module;
  selectedCourse?: string;
  defaultOpen?: boolean;
  isDeleting?: boolean;
  onDeleteModule?: (id: string) => void;
  onEditItem?: (id: string) => void;
  onDeleteItem?: (id: string) => void;
  dragHandleProps?: ButtonHTMLAttributes<HTMLButtonElement>;
  collapseSignal?: number;
}

export const DomainsModuleSection = ({
  module,
  selectedCourse,
  defaultOpen = false,
  isDeleting = false,
  onDeleteModule,
  onDeleteItem,
  dragHandleProps,
  collapseSignal,
}: Props) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(defaultOpen);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "module" | "item";
    id: string;
  } | null>(null);

  useEffect(() => {
    if (collapseSignal === undefined) {
      return;
    }

    setOpen(false);
  }, [collapseSignal]);

  return (
    <div className="space-y-[6px]">
      {/* Header */}
      <div className="flex items-center justify-between bg-light-blue rounded-lg pl-2 pr-4 py-2">
        {dragHandleProps && (
          <button
            type="button"
            className="mr-3 rounded-full bg-white px-3 py-2 text-xs font-medium text-black cursor-grab active:cursor-grabbing"
            {...dragHandleProps}
          >
            Drag
          </button>
        )}
        <Link
          to={{
            pathname: `/domains-tasks/add-domains/${module.id}`,
            search: selectedCourse
              ? `?courseId=${encodeURIComponent(selectedCourse)}`
              : "",
          }}
          state={{
            domainName: module.title,
            price: module.price,
            order: module.order,
            courseId: selectedCourse,
          }}
          className="flex-1 underline-offset-1 hover:underline"
        >
          <div className="flex items-center gap-[10px]">
            <img
              src={DomainModuleIcon}
              alt="Doamin Module icon"
              className="max-w-[32px]"
            />
            <div className="flex flex-col  gap-1">
              <h3 className="self-stretch justify-start text-black text-base font-semibold truncate max-w-[330px]">
                {module.title}
              </h3>
              <p className="justify-start text-paragraph text-xs font-medium flex flex-wrap gap-1">
                {module.task} Task
              </p>
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-3">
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
          {module.items.map((item, index) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-3 border-b border-[#dce5ed] py-2 last:border-b-0"
            >
              <div className="flex min-w-0 items-start gap-[10px]">
                <img
                  src={DomainQuestionIcon}
                  alt="Doamin Question icon"
                  className="max-w-[32px] shrink-0"
                />
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="justify-start text-paragraph text-xs font-medium flex flex-wrap gap-1">
                    {item.taskLabel || `Task ${index + 1}`}
                  </p>
                  <h3 className="self-stretch justify-start text-black text-base font-semibold whitespace-normal break-words">
                    {item.title}
                  </h3>
                </div>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() =>
                    navigate(
                      `/domains-tasks/edit-domains-questions/${module.id}/${item.id}${selectedCourse ? `?courseId=${encodeURIComponent(selectedCourse)}` : ""}`,
                      {
                        state: {
                          title: item.title,
                          domainName: module.title,
                          taskName: item.title,
                          taskId: item.id,
                          courseId: selectedCourse,
                        },
                      }
                    )
                  }
                  className="justify-start text-paragraph text-xs font-medium underline"
                >
                  View Questionnaire
                </button>

                <Button
                  className="rounded-lg"
                  size="icon"
                  key={item.id}
                  disabled={isDeleting}
                  onClick={() =>
                    navigate(`/domains-tasks/domain-edit-item/${module.id}/${item.id}${selectedCourse ? `?courseId=${encodeURIComponent(selectedCourse)}` : ""}`, {
                      state: {
                        title: item.title,
                        domainName: module.title,
                        price: module.price,
                        order: module.order,
                        courseId: selectedCourse,
                      },
                    })
                  }
                >
                  <EditPencil className="w-4" />
                </Button>

                <Button
                  onClick={() => {
                    setDeleteTarget({ type: "item", id: item.id });
                    setConfirmDialogOpen(true);
                  }}
                  className="rounded-lg"
                  size="icon"
                  variant="destructive"
                  disabled={isDeleting}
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
            await onDeleteItem?.(deleteTarget.id);
          }

          setConfirmDialogOpen(false);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
