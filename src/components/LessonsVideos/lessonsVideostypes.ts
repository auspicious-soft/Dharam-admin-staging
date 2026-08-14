export interface ApiLesson {
  _id: string;
  lessonName: string;
  fileName: string;
  fileType: "VIDEO" | "PDF" | "IMAGE" | "QUIZ";
  fileLink: string;
  duration: string | null;
  order: number;
}

export interface ApiModule {
  _id: string;
  courseId: string;
  module: string;
  moduleIntroduction: string;
  order: number;
  price: number;
  lessons: ApiLesson[];
  questions?: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface ModuleItem {
  id: string;
  title: string;
  duration: string;
  type: "video" | "slide" | "quiz";
  fileType?: ApiLesson["fileType"];
  kind?: "lesson" | "question";
  fileLink: string;
  fileName: string;
  order: number;
}

export interface Module {
  id: string;
  courseId: string;
  title: string;
  videos: number;
  slides: number;
  questions: number;
  items: ModuleItem[];

  introduction: string;
  price: number;
  order: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}
