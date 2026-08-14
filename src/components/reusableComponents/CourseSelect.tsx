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
  autoSelect?: boolean;
  disabled?: boolean;
}
const STORAGE_KEY = "selectedCourse";

const CourseSelect = ({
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

        const sortedCourses = data.sort(
          (a, b) => a.order - b.order
        );

        setCourses(sortedCourses);

        if (disabled) {
          return;
        }

        const savedCourse = localStorage.getItem(STORAGE_KEY);
        const isValidSavedCourse = sortedCourses.some(
          (course) => course._id === savedCourse
        );

        if (savedCourse && isValidSavedCourse) {
          onChange(savedCourse);
        } else if (
          autoSelect &&
          sortedCourses.length > 0 &&
          !value
        ) {
          // Auto select first course
          const firstCourseId = sortedCourses[0]._id;

          onChange(firstCourseId);

          localStorage.setItem(
            STORAGE_KEY,
            firstCourseId
          );
        }
      } catch (error) {
        console.error("Failed to load courses:", error);
      }
    };

    loadCourses();
  }, []);

  const handleCourseChange = (courseId: string) => {
    localStorage.setItem(STORAGE_KEY, courseId);
    onChange(courseId);
  };

  return (
    <Select
      value={value}
      onValueChange={handleCourseChange}
      disabled={disabled}
    >
      <SelectTrigger
        className={`
          text-xs max-w-72 w-full gap-6 py-[14px] text-left
          ${
            disabled
              ? "bg-[#E9E9E9] border-[#556378] text-[#556378] cursor-not-allowed"
              : "border-dark-bg text-dark-bg"
          }
        `}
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

export default CourseSelect;
