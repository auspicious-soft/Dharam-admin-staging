import API from "@/services/api";
import { ApiModule } from "./lessonsVideostypes";

interface ModulesResponse {
  success: boolean;
  message: string;
  data: ApiModule[];
}

interface ModuleResponse {
  success: boolean;
  message: string;
  data: ApiModule;
}

// ─── Lesson payload (used in create & update) ────────────────────────────────

export interface LessonPayload {
  lessonName: string;
  fileName: string;
  fileType: "VIDEO" | "PDF" | "IMAGE" | "QUIZ";
  fileLink: string;
  duration?: string;
  order: number;
}

// ─── Lesson detail (returned from GET /admin/lesson?id=) ─────────────────────

export interface ApiLessonDetail {
  _id: string;
  module: string;
  price: number;
  lessonName: string;
  fileName: string;
  fileType: "VIDEO" | "PDF" | "IMAGE" | "QUIZ";
  fileLink: string;
  duration: string | null;
  order: number;
}

interface LessonResponse {
  success: boolean;
  message: string;
  data: ApiLessonDetail;
}

// ─── Module payloads ─────────────────────────────────────────────────────────

export interface CreateModulePayload {
  courseId: string;
  module: string;
  moduleIntroduction: string;
  order: number;
  price: number;
  lessons: LessonPayload[];
}

export interface UpdateModulePayload {
  module?: string;
  moduleIntroduction?: string;
  order?: number;
  price?: number;
  lessons?: LessonPayload[];
}

// ─── Update lesson payload ────────────────────────────────────────────────────

export interface UpdateLessonPayload {
  id: string;
  module?: string;
  price?: number;
  lessonName?: string;
  fileName?: string;
  fileType?: "VIDEO" | "PDF" | "IMAGE" | "QUIZ";
  fileLink?: string;
  duration?: string | null;
  order?: number;
}

export interface CreateLessonPayload {
  price: number;
  lessonName: string;
  fileName: string;
  fileType: "VIDEO" | "PDF" | "IMAGE" | "QUIZ";
  fileLink: string;
  duration: string | null;
}

export interface CreateLessonsPayload {
  moduleId: string;
  lessons: CreateLessonPayload[];
}

// ─── GET all modules for a course ────────────────────────────────────────────

export const lessionVideosModules = async (
  courseId: string,
): Promise<ModulesResponse> => {
  const response = await API.get<ModulesResponse>(
    `/admin/module?courseId=${courseId}`,
  );
  return response.data;
};

// ─── POST – create a new module ──────────────────────────────────────────────

export const createModule = async (
  payload: CreateModulePayload,
): Promise<ModuleResponse> => {
  const response = await API.post<ModuleResponse>("/admin/module", payload);
  return response.data;
};

export const createLessons = async (
  payload: CreateLessonsPayload,
): Promise<void> => {
  await API.post("/admin/lesson", payload);
};

export const updateModule = async (
  id: string,
  payload: UpdateModulePayload,
): Promise<ModuleResponse> => {
  const response = await API.put<ModuleResponse>(
    `/admin/module?id=${encodeURIComponent(id)}`,
    payload,
  );
  return response.data;
};

// ─── GET single lesson ────────────────────────────────────────────────────────

export const getLesson = async (id: string): Promise<LessonResponse> => {
  const response = await API.get<LessonResponse>(`/admin/lesson?id=${id}`);
  return response.data;
};

// ─── PUT – update a lesson ────────────────────────────────────────────────────

export const updateLesson = async (
  payload: UpdateLessonPayload,
): Promise<LessonResponse> => {
  const response = await API.put<LessonResponse>("/admin/lesson", payload);
  return response.data;
};

// ───────────────────────── Delete module (by id) ─────────────────────────

export const deleteModuleById = async (id: string): Promise<void> => {
  await API.delete(`/admin/lesson-module?id=${id}`);
};

export const deleteModuleByAdminModuleId = async (
  id: string,
): Promise<void> => {
  await API.delete(`/admin/module?id=${encodeURIComponent(id)}`);
};

// ───────────────────────── Delete lesson (by id) ─────────────────────────

export const deleteLessonById = async (id: string): Promise<void> => {
  await API.delete(`/admin/lesson?id=${id}`);
};

// ───────────────────────── Upload questionnaire CSV for a module ─────────────────────────

export const uploadLessonQuestionSampleCSV = async (
  courseId: string,
  moduleId: string,
  file: File,
): Promise<void> => {
  const formData = new FormData();
  formData.append("file", file);

  await API.post(
    `/admin/lesson-question-sample-CSV?courseId=${courseId}&moduleId=${moduleId}`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );
};

// ───────────────────────── Download questionnaire sample CSV ─────────────────────────

export const downloadLessonQuestionSampleCSV = async (): Promise<{
  blob: Blob;
  filename: string;
}> => {
  const response = await API.get("/admin/lesson-question-sample-CSV", {
    responseType: "blob",
  });

  const disposition =
    (response.headers?.["content-disposition"] as string | undefined) ||
    (response.headers?.["Content-Disposition"] as string | undefined) ||
    "";
  const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  const filename = match?.[1] || "lesson-question-sample.csv";

  return { blob: response.data, filename };
};

// ───────────────────────── Download module sample CSV ─────────────────────────

export const downloadSampleCsvModule = async (): Promise<{
  blob: Blob;
  filename: string;
}> => {
  const response = await API.get("/admin/sample-csv-module", {
    responseType: "blob",
  });

  const disposition =
    (response.headers?.["content-disposition"] as string | undefined) ||
    (response.headers?.["Content-Disposition"] as string | undefined) ||
    "";
  const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  const filename = match?.[1] || "sample-csv-module.csv";

  return { blob: response.data, filename };
};

// ───────────────────────── Upload module sample CSV ─────────────────────────

export const uploadSampleCsvModule = async (
  courseId: string,
  file: File,
): Promise<void> => {
  const formData = new FormData();
  formData.append("file", file);

  await API.post(`/admin/sample-csv-module?courseId=${courseId}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

// ───────────────────────── Get lesson questions by module ─────────────────────────

export const fetchLessonQuestions = async (moduleId: string) => {
  const response = await API.get(`/admin/lesson-question?moduleId=${moduleId}`);
  return response.data;
};

// ───────────────────────── Create single question ─────────────────────────

export type SingleQuestionType = "MCQ" | "DND" | "FIB";

interface SingleQuestionBody {
  question: string;
  type: SingleQuestionType;
  maxSelection: number;
  explaination: string;
  image?: string;
  mcq?: { text: string; isCorrect: boolean }[];
  dnd?: {
    pairs: { leftId: string; leftText: string; rightId: string }[];
    options: { id: string; text: string }[];
  };
  fib?: { correctOrder: number; answer: string }[];
}

export interface SingleQuestionPayload extends SingleQuestionBody {
  courseId: string;
  practiceExamId?: string;
  domainName?: string;
  moduleId?: string;
  taskId?: string;
}

export type UpdateSingleQuestionPayload = SingleQuestionBody;
export interface UpdateSingleQuestionContext {
  courseId?: string;
  domainName?: string;
  moduleId?: string;
  taskId?: string;
}

export const uploadQuestionImage = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await API.post("/admin/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  const imageUrl = response.data?.data?.key as string | undefined;
  if (!imageUrl) {
    throw new Error("Image upload failed");
  }

  return imageUrl;
};

export const createSingleQuestion = async (
  payload: SingleQuestionPayload,
): Promise<void> => {
  if (payload.practiceExamId) {
    await API.post("/admin/single-question", payload);
    return;
  }

  if (payload.domainName) {
    await API.post("/admin/single-question", payload);
    return;
  }

  if (!payload.moduleId && !payload.taskId) {
    throw new Error("Either moduleId or taskId is required to create a question.");
  }

  if (payload.taskId) {
    await API.post("/admin/task-questions", payload);
    return;
  }

  await API.post("/admin/lesson-question", payload);
};

export const updateSingleQuestion = async (
  questionId: string,
  payload: UpdateSingleQuestionPayload,
  context?: UpdateSingleQuestionContext,
): Promise<void> => {
  if (context?.domainName) {
    await API.put(`/admin/single-question/${questionId}`, {
      courseId: context.courseId,
      domainName: context.domainName,
      ...payload,
    });
    return;
  }

  if (context?.taskId) {
    await API.post("/admin/task-questions", {
      courseId: context.courseId,
      taskId: context.taskId,
      id: questionId,
      ...payload,
    });
    return;
  }

  await API.put(`/admin/lesson-questions/${questionId}`, payload);
};

export const deleteSingleQuestion = async (
  questionId: string,
  context?: UpdateSingleQuestionContext,
): Promise<void> => {
  if (context?.domainName) {
    await API.delete(`/admin/single-question/${questionId}`);
    return;
  }

  if (context?.taskId) {
    await API.delete(
      `/admin/task-questions?id=${encodeURIComponent(questionId)}`,
    );
    return;
  }

  await API.delete(`/admin/lesson-questions/${questionId}`);
};
export const deleteAllQuestion = async (
  questionId: string,
  context?: UpdateSingleQuestionContext,
): Promise<void> => {
  if (context?.domainName) {
    await API.delete(`/admin/single-question/${questionId}`);
    return;
  }

  if (context?.taskId) {
    await API.delete(
      `/admin/task-questions?id=${encodeURIComponent(questionId)}`,
    );
    return;
  }

  await API.delete(`/admin/delete-lessons-questions?id=${questionId}`);
};

// ───────────────────────── Download question sample CSVs ─────────────────────────

const extractFilename = (disposition: string, fallback: string) => {
  const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  return match?.[1] || fallback;
};

const downloadQuestionSampleCSV = async (
  url: string,
  fallbackName: string,
  isPractice?: 0 | 1,
): Promise<{ blob: Blob; filename: string }> => {
  const response = await API.get(url, {
    responseType: "blob",
    params: typeof isPractice === "number" ? { isPractice } : undefined,
  });
  const disposition =
    (response.headers?.["content-disposition"] as string | undefined) ||
    (response.headers?.["Content-Disposition"] as string | undefined) ||
    "";
  return {
    blob: response.data,
    filename: extractFilename(disposition, fallbackName),
  };
};

export const downloadLessonQuestionDNDSampleCSV = async (
  isPractice?: 0 | 1,
) =>
  downloadQuestionSampleCSV(
    "/admin/lesson-question-DND-sample-CSV",
    "lesson-question-dnd-sample.csv",
    isPractice,
  );

export const downloadLessonQuestionFIBSampleCSV = async (
  isPractice?: 0 | 1,
) =>
  downloadQuestionSampleCSV(
    "/admin/lesson-question-FIB-sample-CSV",
    "lesson-question-fib-sample.csv",
    isPractice,
  );

export const downloadLessonQuestionMCQSampleCSV = async (
  isPractice?: 0 | 1,
) =>
  downloadQuestionSampleCSV(
    "/admin/lesson-question-MCQ-sample-CSV",
    "lesson-question-mcq-sample.csv",
    isPractice,
  );
