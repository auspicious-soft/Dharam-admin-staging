import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import RichTextEditor from "@/components/reusableComponents/RichTextEditor";
import FileUploadInput from "./FileUploadInput";
import { toast } from "sonner";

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

interface DomainTaskCardProps {   
  task: Task;
  isEdit: boolean;
  onViewQuestionnaire?: () => void;
  onDownloadSample?: () => void;
  downloadingSample?: boolean;
  updateTask: <K extends keyof Task>(
    taskId: string,
    field: K,
    value: Task[K]
  ) => void;
}

const DomainTaskCard: React.FC<DomainTaskCardProps> = ({
  task,
  isEdit,
  onViewQuestionnaire,
  onDownloadSample,
  downloadingSample = false,
  updateTask,
}) => {
  const isCsvFile = (file: File) =>
    file.type === "text/csv" || file.name.toLowerCase().endsWith(".csv");
  const s3BaseUrl = (import.meta.env.VITE_AWS_BUCKET_PATH as string | undefined) ?? "";
  const resolveDiagramUrl = (value: string) => {
    if (/^https?:\/\//i.test(value)) return value;
    const base = s3BaseUrl.trim();
    if (!base) return value;
    const normalizedBase = base.endsWith("/") ? base : `${base}/`;
    const normalizedValue = value.startsWith("/") ? value.slice(1) : value;
    return `${normalizedBase}${normalizedValue}`;
  };
  const existingDiagramUrl =
    typeof task.flowDiagramUrl === "string" && task.flowDiagramUrl
      ? resolveDiagramUrl(task.flowDiagramUrl)
      : "";
  const showViewQuestionnaireAction = isEdit && Boolean(onViewQuestionnaire);

  return (
    <div className="bg-light-blue rounded-2xl p-4 space-y-4">
      {/* Top Row */}
      <div className="flex flex-wrap gap-3 items-center">
        <Input
          className="lg:w-[190px]"
          placeholder="Label of task"
          value={task.label}
          onChange={(e) => updateTask(task.id, "label", e.target.value)}
        />

        <Input
          className="flex-1"
          placeholder="Name of task"
          value={task.taskName}
          onChange={(e) => updateTask(task.id, "taskName", e.target.value)}
        />
      </div>

      <div className="md:space-y-3 lg:pl-7">
        <div className="rounded-2xl p-4 space-y-4 border border-[#dddddd]">
          {/* Task Details */}
          <div className="space-y-1">
            <Label className="text-paragraph">Task Details</Label>
            <RichTextEditor
              value={task.details}
              onChange={(v) => updateTask(task.id, "details", v)}
            />
          </div>

          {/* Flow Diagram */}
          <div className="space-y-1">
            <Label className="text-paragraph">Flow Diagram</Label>

            {isEdit && task.flowDiagramUrl && (
              <div>
                <img
                  src={
                    typeof task.flowDiagramUrl === "string"
                      ? existingDiagramUrl
                      : URL.createObjectURL(task.flowDiagramUrl)
                  }
                  alt="Flow Diagram"
                  className="rounded-md"
                />
              </div>
            )}
            {/* {isEdit && existingDiagramUrl && (
              <Input
                readOnly
                value={existingDiagramLabel}
                className="cursor-pointer"
                onClick={() =>
                  window.open(existingDiagramUrl, "_blank", "noopener,noreferrer")
                }
              />
            )} */}
            <FileUploadInput
              placeholder={isEdit && existingDiagramUrl ? "Upload new image" : "Select file"}
              accept="image/*"
              maxImageSizeMB={2}
              onFileChange={(file) =>
                updateTask(task.id, "flowDiagramUrl", file ?? undefined)
              }
            />
          </div>

          {/* Examples */}
          <div className="space-y-1">
            <Label className="text-paragraph">Examples</Label>
            <RichTextEditor
              value={task.examples}
              onChange={(v) => updateTask(task.id, "examples", v)}
            />
          </div>

          {/* Keywords */}
          <div className="space-y-1">
            <Label className="text-paragraph">Keywords</Label>
            <RichTextEditor
              value={task.keywords}
              onChange={(v) => updateTask(task.id, "keywords", v)}
            />
          </div>

          {/* Questionnaire */}
          {showViewQuestionnaireAction ? (
            <div className="flex justify-between items-start flex-col gap-2 pb-2">
              <Label className="text-paragraph">Questionnaire CSV</Label>
              <div className="flex gap-2 w-full justify-between items-center">
                <Button variant="link" onClick={onViewQuestionnaire}>
                  View Questionnaire
                </Button>
                {/* <Button variant="link">Replace CSV</Button> */}
              </div>
            </div>
          ) : (
            <div className="flex justify-between items-start flex-col gap-2 pb-2">
              <Label className="text-paragraph">Questionnaire CSV</Label>
              <div className="flex gap-2 w-full items-start lg:items-center flex-col md:flex-row">
                <FileUploadInput
                  placeholder="Select file"
                  accept=".csv,text/csv"
                  multiple
                  onFilesChange={(files) => {
                    if (!files || files.length === 0) {
                      updateTask(task.id, "questionnaire", []);
                      return;
                    }

                    if (files.some((file) => !isCsvFile(file))) {
                      toast.error("Only .csv files are allowed.");
                      updateTask(task.id, "questionnaire", []);
                      return;
                    }

                    updateTask(task.id, "questionnaire", files);
                  }}
                />

                <Button
                  className="rounded-[10px] !text-xs font-medium !py-2 bg-paragraph !px-5"
                  onClick={onDownloadSample}
                  disabled={downloadingSample}
                >
                  {downloadingSample ? "Downloading..." : "Download Sample"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DomainTaskCard;
