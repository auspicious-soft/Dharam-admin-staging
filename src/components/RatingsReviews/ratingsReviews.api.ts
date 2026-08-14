import API from "@/services/api";

export interface RatingItem {
  _id: string;
  courseId: string;
  userName: string;
  company: string;
  title: string;
  source: string;
  feedback: string;
  stars: number;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  updatedAt: string;
}

export interface RatingsPagination {
  totalCount: number;
  totalPages: number;
  page: number;
  limit: number;
  next: boolean;
  previous: boolean;
}

export interface GetRatingsResponse {
  success: boolean;
  message: string;
  data: {
    data: RatingItem[];
    pagination: RatingsPagination;
  };
}

export interface GetRatingsParams {
  page?: number;
  limit?: number;
  courseId?: string;
}

export const ratingsApi = {
  getRatingDropdown: async (): Promise<{ success: boolean; data: string[] }> => {
    const { data } = await API.get("/admin/ratings-dropdown");
    return data;
  },

  getRatings: async (params: GetRatingsParams): Promise<GetRatingsResponse> => {
    const { data } = await API.get("/admin/ratings", { params });
    return data;
  },

  saveRating: async (payload: {
    courseId: string;
    userName: string;
    company: string;
    title: string;
    source: string;
    feedback: string;
    stars: number;
  }) => {
    const { data } = await API.post("/admin/ratings", payload);
    return data;
  },

  updateRating: async (
    id: string,
    payload: Partial<{
      courseId: string;
      userName: string;
      company: string;
      title: string;
      source: string;
      feedback: string;
      stars: number;
    }>
  ) => {
    const { data } = await API.put("/admin/ratings", { id, ...payload });
    return data;
  },

deleteRating: async (id: string) => {
  const { data } = await API.delete("/admin/ratings", {
    params: { id },
  });
  return data;
},
};