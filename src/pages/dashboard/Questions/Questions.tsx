"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { ReusableFilterTabs } from "@/components/reusableComponents/ReusableFilterTabs";
import { FileItem } from "@/components/Questions/questions.data";
import { Button } from "@/components/ui/button";
import { QuestionsColumns } from "@/components/Questions/questions.columns";
import QuestionsTable from "@/components/Questions/QuestionsTable";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import TableSearch from "@/components/reusableComponents/TableSearch";
import { Upload } from "iconoir-react";
import { Loader2 } from "lucide-react";
import API from "@/services/api";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  downloadLessonQuestionDNDSampleCSV,
  downloadLessonQuestionFIBSampleCSV,
  downloadLessonQuestionMCQSampleCSV,
} from "@/components/LessonsVideos/lessionVideosModules";
import UploadQuestionsCsvDialog from "@/components/Questions/UploadQuestionsCsvDialog";

interface AdminQuestionsResponse {
  success?: boolean;
  message?: string;
  data?: {
    data?: Array<{
      count?: number;
      domainName?: string;
    }>;
  };
}

const Questions = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<
    "mockQuestions" | "practiceQuestions"
  >("mockQuestions");
  const [selectedCourse, setSelectedCourse] = useState("");
  const [tableData, setTableData] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [downloadingSample, setDownloadingSample] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [domainSearch, setDomainSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadQuestions = useCallback(async () => {
    const courseId = selectedCourse;
    const isPractice = activeTab === "practiceQuestions";
    if (!courseId) {
      setTableData([]);
      return;
    }
    try {
      setLoading(true);
      setError(null);

      const res = await API.get<AdminQuestionsResponse>(
        `/admin/questions?courseId=${courseId}&isPractice=${isPractice}`
      );

      const rows = (res.data?.data?.data || []).map((item, index) => ({
        id: `${activeTab}-${index + 1}`,
        categoryName: item.domainName || "Untitled",
        totalQuestions: Number(item.count || 0),
        type: isPractice ? "Practice Questions" : "Mock Questions",
      }));

      setTableData(rows);
      console.log("GET /admin/questions response:", res.data);
    } catch (error) {
      setTableData([]);
      setError("Failed to fetch questions summary.");
      console.error("Failed to fetch /admin/questions:", error);
    } finally {
      setLoading(false);
    }
  }, [activeTab, selectedCourse]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const filteredData = useMemo(() => {
    const selectedType =
      activeTab === "mockQuestions" ? "Mock Questions" : "Practice Questions";
    const searchTerm = domainSearch.trim().toLowerCase();

    return tableData.filter(
      (item) =>
        item.type === selectedType &&
        (!searchTerm || item.categoryName.toLowerCase().includes(searchTerm))
    );
  }, [activeTab, domainSearch, tableData]);

  const handleCategoryClick = (row: FileItem) => {
    const courseId = selectedCourse;

    navigate(
      `/questions/QuestionsView/${encodeURIComponent(
        row.categoryName
      )}?courseId=${encodeURIComponent(courseId)}`
    );
  };

  const handleDeleteCategory = async (row: FileItem) => {
    const courseId = selectedCourse;

    try {
      await API.delete("/admin/questionsByDomain", {
        params: {
          courseId,
          domainName: row.categoryName,
        },
      });

      toast.success(`Deleted "${row.categoryName}" questions successfully.`);
      await loadQuestions();
    } catch (deleteError) {
      console.error("Failed to delete /admin/questionsByDomain:", deleteError);
      toast.error("Failed to delete questions.");
    }
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.URL.revokeObjectURL(url);
  };

  const handleDownloadSample = async () => {
    try {
      setDownloadingSample(true);
      const isPractice: 0 | 1 = activeTab === "practiceQuestions" ? 1 : 0;

      const [mcq, fib, dnd] = await Promise.all([
        downloadLessonQuestionMCQSampleCSV(isPractice),
        downloadLessonQuestionFIBSampleCSV(isPractice),
        downloadLessonQuestionDNDSampleCSV(isPractice),
      ]);

      triggerDownload(mcq.blob, mcq.filename);
      triggerDownload(fib.blob, fib.filename);
      triggerDownload(dnd.blob, dnd.filename);

      toast.success("Sample CSV files downloaded successfully.");
    } catch (downloadError) {
      console.error("Failed to download sample CSV files:", downloadError);
      toast.error("Failed to download sample CSV files.");
    } finally {
      setDownloadingSample(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">Questions</h2>
        <CourseSelect value={selectedCourse} onChange={setSelectedCourse} />
      </div>

      <div className="flex justify-between items-center flex-wrap gap-3">
        <ReusableFilterTabs
          value={activeTab}
          defaultValue="mockQuestions"
          onValueChange={(value) =>
            setActiveTab(value as "mockQuestions" | "practiceQuestions")
          }
          tabs={[
            { value: "mockQuestions", label: "Mock Questions" },
            { value: "practiceQuestions", label: "Practice Questions" },
          ]}
        />

        <div className="flex flex-wrap gap-2 md:gap-3 items-center">
          <TableSearch
            value={domainSearch}
            onChange={setDomainSearch}
            placeholder="Search domain"
            disabled={loading || !selectedCourse}
          />

          {activeTab === "mockQuestions" ? (<Button
            variant="outline"
            className="h-[44px] flex border-paragraph text-paragraph items-center gap-1 md:gap-2 !text-xs"
            onClick={handleDownloadSample}
            disabled={downloadingSample}
          >
            {downloadingSample ? "Downloading..." : "Download Sample"}
          </Button>) : null}
          {activeTab === "mockQuestions" ?  (<Button
            variant="secondary"
            className="h-[44px] flex items-center gap-1 md:gap-2"
            onClick={() => setUploadDialogOpen(true)}
          >
            <Upload className="w-4 h-4" />
            Upload CSV
          </Button>) : null}
        </div>
      </div>

      {loading ? (
        <div className="min-h-[220px] flex items-center justify-center gap-2 text-sm text-muted-foreground rounded-xl border border-border bg-background">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading questions...</span>
        </div>
      ) : (
        <QuestionsTable
          data={filteredData}
          columns={QuestionsColumns(activeTab, {
            onCategoryClick: handleCategoryClick,
            onDelete: handleDeleteCategory,
          })}
        />
      )}
      {error && <p className="text-sm text-red-500">{error}</p>}

      <UploadQuestionsCsvDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        courseId={selectedCourse}
        isPractice={activeTab === "practiceQuestions" ? 1 : 0}
        onSuccess={loadQuestions}
      />
    </div>
  );
};

export default Questions;
