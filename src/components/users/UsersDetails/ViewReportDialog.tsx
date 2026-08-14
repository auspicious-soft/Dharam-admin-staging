"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
} from "@/components/ui/dialog";
import { DialogTitle } from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import ReportIcon from "@/assets/report-icon.png";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

type DomainScore = {
  name: string;
  percentage: number;
  correct?: number;
  total?: number;
};

export type ReportRemark = {
  start: number;
  end: number;
  remarks: string;
};

export type ReportData = {
  score: number;
  timeSpent: string;
  correct: number;
  incorrect: number;
  unanswered: number;
  domains: DomainScore[];
  remarks?: ReportRemark[];
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report?: ReportData;
  file?: {
    score?: string;
    timeTaken?: string;
    status?: string;
    remarks?: ReportRemark[];
  } | null;
};

const dummyReportData: ReportData = {
  score: 66,
  timeSpent: "04:20:16 hrs",
  correct: 16,
  incorrect: 16,
  unanswered: 16,
  domains: [
    { name: "Domain 1", percentage: 66, correct: 2, total: 3 },
    { name: "Domain 2", percentage: 72, correct: 5, total: 7 },
    { name: "Domain 3", percentage: 58, correct: 4, total: 7 },
  ],
  remarks: [
    { start: 0, end: 50, remarks: "Below Target" },
    { start: 50, end: 75, remarks: "Target" },
    { start: 75, end: 100, remarks: "Above Target" },
  ],
};

const SummaryCard = ({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) => (
  <div
    className="text-white rounded-xl px-4 py-[14px] flex justify-between items-center"
    style={{ backgroundColor: color }}
  >
    <span className="text-base font-medium">{label}</span>
    <span className="text-base font-medium">{value}</span>
  </div>
);

const formatPercentage = (value: number) => {
  if (!Number.isFinite(value)) {
    return "0";
  }

  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
};

const getDomainRemarkLabel = (
  percentage: number,
  remarks: ReportRemark[] = [],
) => {
  if (!Number.isFinite(percentage) || remarks.length === 0) {
    return "-";
  }

  const sortedRemarks = [...remarks].sort((a, b) => a.start - b.start);

  const matchedRemark = sortedRemarks.find((remark, index) => {
    const isLastRemark = index === sortedRemarks.length - 1;

    return (
      percentage >= remark.start &&
      (percentage < remark.end || (isLastRemark && percentage <= remark.end))
    );
  });

  return matchedRemark?.remarks || "-";
};

const formatDomainCount = (domain: DomainScore) => {
  if (
    typeof domain.correct !== "number" ||
    typeof domain.total !== "number" ||
    !Number.isFinite(domain.correct) ||
    !Number.isFinite(domain.total)
  ) {
    return null;
  }

  return `${domain.correct}/${domain.total}`;
};

const sanitizeDomainName = (name?: string) => {
  const trimmedName = String(name ?? "").trim();

  if (!trimmedName) {
    return "Unknown Domain";
  }

  const cleanedName = trimmedName
    .replace(/(?:\s*[-–—]\s*|\s*[,;]\s*)(-?\d+)(?:\s*[,;]\s*-?\d+)*\s*$/u, "")
    .trim();

  return cleanedName || "Unknown Domain";
};

const getReportFromFile = (file?: Props["file"]): ReportData | null => {
  if (!file) {
    return null;
  }

  const rawScore = String(file.score ?? "").trim();
  const percentagePart = rawScore.split("%")[0]?.trim();
  const parsedScore = Number(percentagePart);

  return {
    score: Number.isFinite(parsedScore) ? parsedScore : 0,
    timeSpent: file.timeTaken?.trim() || "-",
    correct: 0,
    incorrect: 0,
    unanswered: 0,
    domains: [],
    remarks: file.remarks ?? [],
  };
};

const ViewReportDialog = ({ open, onOpenChange, report, file }: Props) => {
  const fallbackFromFile = getReportFromFile(file);
  const reportData = report ?? fallbackFromFile ?? dummyReportData;

  const total =
    reportData.correct + reportData.incorrect + reportData.unanswered;

  const correctPercent = total > 0 ? (reportData.correct / total) * 100 : 0;
  const incorrectPercent = total > 0 ? (reportData.incorrect / total) * 100 : 0;
  const unansweredPercent =
    total > 0 ? (reportData.unanswered / total) * 100 : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader className="gap-4">
          <img
            src={ReportIcon}
            alt="Report Icon"
            className="max-w-[80px] md:max-w-[100px] m-auto"
          />

          <DialogTitle className="text-center text-2xl lg:text-3xl font-bold">
            You've Scored
          </DialogTitle>
          <VisuallyHidden>
            <DialogDescription></DialogDescription>
          </VisuallyHidden>

          <div className="text-center text-primary_heading text-3xl md:text-[50px] font-bold leading-snug">
            {reportData.score}%
          </div>
        </DialogHeader>

        <div className="px-4 py-[13px] bg-white rounded-lg flex justify-between border border-[#0a4ba8]/10">
          <p className="text-paragraph text-base font-medium">
            Total Time Spent
          </p>
          <p className="text-primary_heading text-base font-semibold">
            {reportData.timeSpent}
          </p>
        </div>

        <div className="flex w-full h-2 rounded-full overflow-hidden gap-1">
          <div
            className="bg-[#53A32D] rounded-full"
            style={{ width: `${correctPercent}%` }}
          />
          <div
            className="bg-[#ff2121] rounded-full"
            style={{ width: `${incorrectPercent}%` }}
          />
          <div
            className="bg-[#ffa421] rounded-full"
            style={{ width: `${unansweredPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-[10px]">
          <SummaryCard
            label="Correct"
            value={reportData.correct}
            color="#53A32D"
          />
          <SummaryCard
            label="Incorrect"
            value={reportData.incorrect}
            color="#ff2121"
          />
          <SummaryCard
            label="Unanswered"
            value={reportData.unanswered}
            color="#ffa421"
          />
        </div>

        <div className="p-4 lg:p-5 bg-white rounded-lg border border-[#0a4ba8]/10">
          <h3 className="text-sm font-semibold mb-2">Score Breakdown</h3>

          {reportData.domains.length === 0 && (
            <div className="py-2 text-paragraph text-sm">
              No score breakdown available.
            </div>
          )}

          {reportData.domains.map((domain, index) => {
            const domainCount = formatDomainCount(domain);

            return (
              <div
                key={index}
                className="flex justify-between gap-3 py-2 flex-col sm:flex-row"
              >
                <span className="text-paragraph text-base font-medium">
                  {sanitizeDomainName(domain.name)}
                </span>
                <span className="text-primary_heading text-base font-semibold text-left sm:text-right">
                  {formatPercentage(domain.percentage)}% Correct
                  {domainCount ? ` (${domainCount})` : ""} -{" "}
                  {getDomainRemarkLabel(domain.percentage, reportData.remarks)}
                </span>
              </div>
            );
          })}
        </div>

        <Button
          variant="outline"
          className="w-full rounded-full"
          onClick={() => onOpenChange(false)}
        >
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default ViewReportDialog;
