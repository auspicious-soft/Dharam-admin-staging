export type ExamSyllabusItem = {
  domain: string;
  percentage: number;
};

export type ExamRemarkItem = {
  start: number;
  end: number;
  remarks: string;
};

export type FileItem = {
  id: string;
  courseId?: string;
  order: number;
  name: string;
  totalQuestions: number;
  plan: string;
  duration: string;
  numberOfQuestions?: number;
  timeInMin?: string;
  price?: number;
  isRandom?: boolean;
  passingPercentage?: number;
  instructions?: string;
  syllabus?: ExamSyllabusItem[];
  remarks?: ExamRemarkItem[];
  type?: "Mock Questions" | "Practice Questions";
  status?: "ACTIVE" | "INACTIVE" | "DELETED" | string;
};

export const filesData: FileItem[] = [
  {
    id: "1",
    order: 1,
    name: "Project Management Exam",
    totalQuestions: 580,
    plan: "Gold",
    duration: "03:40:00",
    type: "Mock Questions",
  },
  {
    id: "2",
    order: 2,
    name: "Project Management Quiz",
    totalQuestions: 580,
    plan: "Silver",
    duration: "03:40:00",
    type: "Mock Questions",
  },
  {
    id: "3",
    order: 3,
    name: "Management Assessment",
    totalQuestions: 580,
    plan: "Platinum",
    duration: "03:40:00",
    type: "Practice Questions",
  },
  {
    id: "4",
    order: 4,
    name: "Exploring Literature Test",
    totalQuestions: 580,
    plan: "Gold",
    duration: "03:40:00",
    type: "Practice Questions",
  },
];
