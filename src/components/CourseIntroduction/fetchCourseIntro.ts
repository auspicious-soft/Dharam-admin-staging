import API from "@/services/api";

/* ===========================
   TYPES
=========================== */

export interface Pointer {
  value?: string;
  title?: string;
  description?: string;
}

export interface SectionData {
  title: string;
  pointers: Pointer[];
}

export interface UploadFile {
  nameOfFile: string;
  type: string;
  url: string;
}

export interface CourseIntroResponse {
  _id: string;
  courseId: {
    _id: string;
    name: string;
  };
  description: string;
  status: string;
  uploadFiles?: {
    title: string;
    files: UploadFile[];
  };

  // Dynamic keys: section_1, section_2, accordion_1, accordion_2 ... (unlimited)
  [key: string]: unknown;
}

export interface SaveCourseIntroPayload {
  description: string;
  status?: string;
  uploadFiles?: {
    title: string;
    files: UploadFile[];
  };
  [key: string]: unknown;
}

/* ===========================
   GET COURSE INTRO
=========================== */

export const fetchCourseIntro = async (
  courseId: string
): Promise<CourseIntroResponse | null> => {
  const res = await API.get(`/admin/course-intro/${courseId}`);

  if (!res.data.success) return null;

  return res.data.data;
};

/* ===========================
   CREATE / UPDATE
=========================== */

export const saveCourseIntro = async (
  courseId: string,
  payload: SaveCourseIntroPayload | FormData
) => {
  const res = await API.post(`/admin/course-intro/${courseId}`, payload);

  return res.data;
};