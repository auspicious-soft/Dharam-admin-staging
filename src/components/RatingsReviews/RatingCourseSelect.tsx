import React, { useEffect, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchCourses } from "../Courses/coursesApi";
import { CourseType } from "../Courses/courseType";

interface CourseSelectProps {
  value: string;
  onChange: (value: string) => void;
  autoSelect?: boolean; // ← false = show placeholder, true = auto-pick first course (default)
  disabled?: boolean;
}

const RatingCourseSelect = ({ 
  value,
  onChange,
  autoSelect = true,
  disabled = false,
}: CourseSelectProps) => {
  const [courses, setCourses] = useState<CourseType[]>([]);

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const data = await fetchCourses();
        const sortedCourses = data.sort((a, b) => a.order - b.order);
        setCourses(sortedCourses);

        // Only auto-select first course when autoSelect is true
        if (autoSelect && sortedCourses.length > 0 && !value) {
          onChange(sortedCourses[0]._id);
        }
      } catch (error) {
        console.error("Failed to load courses:", error);
      }
    };

    loadCourses();
  }, []);

  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger
        className="
      flex justify-between items-center px-4 py-[16px] bg-white rounded-[99px] outline-none w-full border border-input border-[#e8e8e8] text-paragraph text-sm font-light shadow-none transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
      >
        <SelectValue placeholder="Select Course" />
      </SelectTrigger>

      <SelectContent>
        {courses.map((course) => (
          <SelectItem key={course._id} value={course._id}>
            {course.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default RatingCourseSelect;
