import API from "@/services/api";

export type ReportedProblemItem = {
  _id: string;
  identifier?: string;
  comments: string;
  resolvedAt: string | null;
  resolvedComments: string | null;
  status: string;
  createdAt: string;
  userId: {
    fullName: string;
    email: string;
  } | null;
  type : string;
};

export type TicketsPagination = {
  totalCount: number;
  totalPages: number;
  page: number;
  limit: number;
  next: boolean;
  previous: boolean;
};

export type ReportedProblemsPayload = {
  data: ReportedProblemItem[];
  sendReportEmail: boolean;
  pagination: TicketsPagination;
};

type ResolveReportedProblemPayload = {
  sendReportEmail?: boolean;
};

export const getReportedProblems = async ({
  courseId,
  page,
  limit,
  search,
}: {
  courseId: string;
  page: number;
  limit: number;
  search?: string;
}) => {
  const response = await API.get("/admin/reported-problems", {
    params: {
      id: courseId,
      page,
      limit,
      ...(search?.trim() ? { search: search.trim() } : {}),
    },
  });

  const container = response?.data?.data;
  const pagination = container?.pagination;

  return {
    data: Array.isArray(container?.data) ? container.data : [],
    sendReportEmail: container?.sendReportEmail === true,
    pagination: {
      totalCount: Number(pagination?.totalCount ?? 0),
      totalPages: Number(pagination?.totalPages ?? 1),
      page: Number(pagination?.page ?? page),
      limit: Number(pagination?.limit ?? limit),
      next: Boolean(pagination?.next),
      previous: Boolean(pagination?.previous),
    },
  } as ReportedProblemsPayload;
};

export const resolveReportedProblem = async (
  id: string,
  sendReportEmail: boolean,
  resolvedComments: string,
) => {
  const response = await API.post("/admin/reported-problems", {
    id,
    status: "RESOLVED",
    sendReportEmail,
    resolvedComments,
  });

  const topLevel = response?.data;
  const nestedData = topLevel?.data;
  const nestedNestedData = nestedData?.data;

  const resolvedSendReportEmail =
    typeof topLevel?.sendReportEmail === "boolean"
      ? topLevel.sendReportEmail
      : typeof nestedData?.sendReportEmail === "boolean"
        ? nestedData.sendReportEmail
        : typeof nestedNestedData?.sendReportEmail === "boolean"
          ? nestedNestedData.sendReportEmail
          : undefined;

  return {
    sendReportEmail: resolvedSendReportEmail,
  } as ResolveReportedProblemPayload;
};

export const updateSendReportEmail = async (sendReportEmail: boolean) => {
  const response = await API.put(
    `/admin/certificates?sendReportEmail=${sendReportEmail}`,
  );

  return response.data;
};
