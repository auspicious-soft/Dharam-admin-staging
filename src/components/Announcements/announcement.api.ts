import API from "@/services/api";

export const getAnnouncements = async (courseId: string, page = 1, limit = 10) => {
  const response = await API.get("/admin/notifications", {
    params: {
      courseId,
      type: "ANNOUNCEMENT",
      page,
      limit,
    },
  });
  return response.data;
};

export const addAnnouncement = async (payload: {
  title: string;
  courseId: string;
  description: string;
  type: string;
  date: string;
  time: string;
  timeZone: string;
}) => {
  const response = await API.post("/admin/notifications", payload);
  return response.data;
};

export const deleteAnnouncement = async (id: string, courseId: string) => {
  const response = await API.delete("/admin/notifications", {
    params: { id, courseId },
  });
  return response.data;
};