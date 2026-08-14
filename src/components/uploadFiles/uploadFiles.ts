import API from "@/services/api";
import { UploadFilesApiResponse, UploadFilesPagination } from "./uploadFiles.data";

const S3_BASE_URL = import.meta.env.VITE_AWS_BUCKET_PATH;

const DEFAULT_UPLOAD_FILES_PAGINATION: UploadFilesPagination = {
  totalCount: 0,
  totalPages: 1,
  page: 1,
  limit: 10,
  next: false,
  previous: false,
};

export const getUploadFiles = async (
  type = "All",
  search = "",
  page = 1,
  limit = 10
) => {
  const res = await API.get<UploadFilesApiResponse>("/admin/upload-files", {
    params: {
      type,
      page,
      limit,
      search,
    },
  });

  const files = res.data.data.data ?? [];
  const pagination = res.data.data.pagination ?? DEFAULT_UPLOAD_FILES_PAGINATION;

  const fileTypeMap: Record<string, "videos" | "images" | "files"> = {
    Video: "videos",
    Image: "images",
    File: "files",
  };

  return {
    files: files.map((item) => ({
      id: item._id,
      name: item.fileName,
      category: item.fileCategory,
      course: item.courseId?.name ?? "",
      link: `${S3_BASE_URL}${item.url}`,
      previewLink: item.newUrl || `${S3_BASE_URL}${item.url}`,
      fileType: fileTypeMap[item.fileCategory] || "files",
    })),
    pagination: {
      totalCount: Number(pagination.totalCount ?? 0),
      totalPages: Math.max(1, Number(pagination.totalPages ?? 1)),
      page: Math.max(1, Number(pagination.page ?? page)),
      limit: Math.max(1, Number(pagination.limit ?? limit)),
      next: Boolean(pagination.next),
      previous: Boolean(pagination.previous),
    },
  };
};

export const deleteUploadFile = async (id: string) => {
  await API.delete("/admin/upload-files", {
    params: { id },
  });
};
