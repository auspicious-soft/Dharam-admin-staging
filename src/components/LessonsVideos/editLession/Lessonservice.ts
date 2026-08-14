import API from "@/services/api";

export interface LessonData {
  _id: string;
  module: string;
  moduleIntroduction: string;
  price: number;
  lessonName: string;
  fileName: string;
  fileType: "PDF" | "VIDEO" | "Video" | "";
  fileLink: string;
  duration: string | null;
  order: number;
}

export interface LessonResponse {
  success: boolean;
  message: string;
  data: LessonData;
}

export const fetchLessonById = async (id: string): Promise<LessonData> => {
  const response = await API.get<LessonResponse>(`/admin/lesson?id=${id}`);
  return response.data.data;
};

export const updateLessonById = async (
  id: string,
  payload: Partial<LessonData>
): Promise<LessonData> => {
  const response = await API.put<LessonResponse>(
    `/admin/lesson?id=${id}`,
    payload
  );
  return response.data.data;
};