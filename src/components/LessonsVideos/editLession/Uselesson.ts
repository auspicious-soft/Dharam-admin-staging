import { useState, useEffect } from "react";
import { fetchLessonById, updateLessonById, LessonData } from "./Lessonservice";

interface UseLessonReturn {
  lesson: LessonData | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  setLesson: React.Dispatch<React.SetStateAction<LessonData | null>>;
  saveLesson: (payload: Partial<LessonData>) => Promise<boolean>;
}

export const useLesson = (id: string | undefined): UseLessonReturn => {
  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchLessonById(id);
        setLesson(data);
      } catch (err) {
        setError("Failed to fetch lesson data.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const saveLesson = async (payload: Partial<LessonData>): Promise<boolean> => {
    if (!id) return false;
    try {
      setSaving(true);
      setError(null);
      const updated = await updateLessonById(id, payload);
      setLesson(updated);
      return true;
    } catch (err: any) {
  console.log("Backend full error:", err?.response?.data); // 👈 ADD THIS

  const message =
    err?.response?.data?.message ??
    err?.message ??
    "Failed to save lesson.";

  setError(message);
  console.error(err);
  return false;
}
  };

  return { lesson, loading, saving, error, setLesson, saveLesson };
};