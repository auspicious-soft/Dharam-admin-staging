export interface ApiUploadFile {
  _id: string;
  fileName: string;
  fileCategory: string;
  url: string;
  newUrl?: string;
  courseId?: {
    name: string;
  };
}

export interface UploadFilesApiResponse {
  success: boolean;
  data: {
    data: ApiUploadFile[];
    pagination?: UploadFilesPagination;
  };
}

export interface UploadFilesPagination {
  totalCount: number;
  totalPages: number;
  page: number;
  limit: number;
  next: boolean;
  previous: boolean;
}

export interface FileItem {
  id: string;
  name: string;
  category: string;
  course: string;
  link: string;
  previewLink: string;
  fileType: "videos" | "images" | "files";
}
