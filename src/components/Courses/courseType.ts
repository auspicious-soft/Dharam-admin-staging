export type CourseStatus = "ACTIVE" | "INACTIVE";

export interface CourseType {
  _id: string;
  name: string;
  image: string | null;
  order: number;
  status: CourseStatus;
  hasLessons: boolean;
  hasDomainTask: boolean;
  hasPracticeQuestion: boolean;
  hasMockExam: boolean;
  hasFlashCards: boolean;
  hasApplicationSupport: boolean;
  hasExamStrategy: boolean;
  hasCertificates: boolean;
}
