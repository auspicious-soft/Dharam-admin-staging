import API from "@/services/api";
import { CourseType } from "./courseType";

interface ApiCourse {
  _id: string;
  name: string;
  image: string | null;
  order: number;
  status: "ACTIVE" | "INACTIVE";
  hasLessons?: boolean;
  hasDomainTask?: boolean;
  hasPracticeQuestion?: boolean;
  hasMockExam?: boolean;
  hasFlashCards?: boolean;
  hasApplicationSupport?: boolean;
  hasExamStrategy?: boolean;
  hasCertificates?: boolean;
}

export interface CoursePayload {
  name: string;
  status: "ACTIVE" | "INACTIVE";
  hasLessons: boolean;
  hasDomainTask: boolean;
  hasPracticeQuestion: boolean;
  hasMockExam: boolean;
  hasFlashCards: boolean;
  hasApplicationSupport: boolean;
  hasExamStrategy: boolean;
  hasCertificates: boolean;
  image?: File | null;
  existingImage?: string | null;
}
/* ========================================
   FETCH COURSES
======================================== */

export const fetchCourses = async (): Promise<CourseType[]> => {
  const response = await API.get("/admin/course");
  return response.data.data.map((course: ApiCourse): CourseType => ({
    _id: course._id,
    name: course.name,
    image: course.image,
    order: course.order,
    status: course.status === "ACTIVE" ? "ACTIVE" : "INACTIVE",
    hasLessons: Boolean(course.hasLessons),
    hasDomainTask: Boolean(course.hasDomainTask),
    hasPracticeQuestion: Boolean(course.hasPracticeQuestion),
    hasMockExam: Boolean(course.hasMockExam),
    hasFlashCards: Boolean(course.hasFlashCards),
    hasApplicationSupport: Boolean(course.hasApplicationSupport),
    hasExamStrategy: Boolean(course.hasExamStrategy),
    hasCertificates: Boolean(course.hasCertificates),
  }));
};

/* ========================================
   DELETE COURSE
======================================== */

export const deleteCourse = async (id: string): Promise<void> => {
  await API.delete("/admin/course", { params: { id } });
};

/* ========================================
   IMAGE UPLOAD API
======================================== */

export const uploadImage = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file); // must match backend

  const response = await API.post("/admin/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data.data.key; 
};

/* ========================================
   CREATE COURSE
======================================== */
export const createCourse = async (
  payload: CoursePayload
): Promise<void> => {
  let imageKey: string | null = null;

  if (payload.image instanceof File) {
    imageKey = await uploadImage(payload.image);
  }
  await API.post("/admin/course", {
    name: payload.name,
    status: payload.status,
    image: imageKey,
    hasLessons: payload.hasLessons,
    hasDomainTask: payload.hasDomainTask,
    hasPracticeQuestion: payload.hasPracticeQuestion,
    hasMockExam: payload.hasMockExam,
    hasFlashCards: payload.hasFlashCards,
    hasApplicationSupport: payload.hasApplicationSupport,
    hasExamStrategy: payload.hasExamStrategy,
    hasCertificates: payload.hasCertificates,
  });
};

/* ========================================
   UPDATE COURSE
======================================== */

export const updateCourse = async (
  id: string,
  payload: CoursePayload
): Promise<void> => {
  let imageKey = payload.existingImage || null;

  // Upload new image if selected
  if (payload.image instanceof File) {
    imageKey = await uploadImage(payload.image);
  }

  await API.patch("/admin/course", {
    id,
    name: payload.name,
    status: payload.status,
    image: imageKey,
    hasLessons: payload.hasLessons,
    hasDomainTask: payload.hasDomainTask,
    hasPracticeQuestion: payload.hasPracticeQuestion,
    hasMockExam: payload.hasMockExam,
    hasFlashCards: payload.hasFlashCards,
    hasApplicationSupport: payload.hasApplicationSupport,
    hasExamStrategy: payload.hasExamStrategy,
    hasCertificates: payload.hasCertificates,
  });
};

/* ========================================
   UPDATE COURSE ORDER
======================================== */

export const updateCourseOrder = async (
  fromId: string,
  fromOrder: number,
  toId: string,
  toOrder: number
): Promise<void> => {
  await API.put("/admin/course", {
    from: {
      id: fromId,
      order: fromOrder,
    },
    to: {
      id: toId,
      order: toOrder,
    },
  });
};
