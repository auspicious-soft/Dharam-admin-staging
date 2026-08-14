// types.ts
export type ContentType = "video" | "slide" | "quiz";

export interface ContentItem {
  id: string;
  title: string;
  duration: string;
  type: ContentType;
  kind?: "lesson" | "question";
}

export interface Module {
  id: string;
  courseId: string;
  title: string;
  videos: number;
  slides: number;
  questions: number;
  items: ContentItem[];
}
