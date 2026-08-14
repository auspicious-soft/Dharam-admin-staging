import API from "@/services/api";

export const getPlans = async (months: 1 | 3, courseId: string) => {
  const response = await API.get("/admin/get-plans", {
    params: { months, courseId },
  });

  return response.data;
};

export const getExamData = async (courseId: string) => {
  const response = await API.get("/admin/exam-data", {
    params: { courseId },
  });

  return response.data;
};

export interface UpdatePlanPayload {
  courseId: string;
  planId: string ;
  level: number;
  questionOfTheDay: boolean;
  applicationSupport: boolean;
  domainAndTask: boolean;
  flashCards: boolean;
  digitalStudyMaterial: boolean;
  expertVideoModule: boolean;
  practiceExams: string[];
  mockExams: string[];
  planDescription: string;
  status: string;
}

export const updatePlan = async (payload: UpdatePlanPayload) => {
  const response = await API.post("/admin/plans", payload);
  return response.data;
};

export interface UpdatePlanPricePayload {
  planId: string | number;
  newAmount: number;
}

export const updatePlanPrice = async (payload: UpdatePlanPricePayload) => {
  const response = await API.put("/admin/plan-prices", payload);
  return response.data;
};
