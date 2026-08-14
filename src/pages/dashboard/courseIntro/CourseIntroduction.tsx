import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import SectionRenderer from "@/components/CourseIntroduction/SectionRenderer";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import {
  fetchCourseIntro,
  CourseIntroResponse,
  type SectionData,
  type UploadFile,
} from "@/components/CourseIntroduction/fetchCourseIntro";
import { fetchCourses } from "@/components/Courses/coursesApi";
import { CourseType } from "@/components/Courses/courseType";

type Section =
  | {
      id: string;
      type: "bullets";
      title: string;
      items: { description: string }[];
    }
  | {
      id: string;
      type: "accordion";
      title: string;
      items: { title: string; content: string }[];
    }
  | {
      id: string;
      type: "cards";
      title: string;
      items: { label: string; url: string }[];
    };

const CourseIntroduction = () => {
  const navigate = useNavigate();
  const S3_BASE_URL = import.meta.env.VITE_AWS_BUCKET_PATH;
  const [selectedCourse, setSelectedCourse] = useState("");
  const [courseData, setCourseData] = useState<CourseIntroResponse | null>(
    null,
  );
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(false);
  const [courseName, setCourseName] = useState("");
  const [courses, setCourses] = useState<CourseType[]>([]);
  const [showAddContentPrompt, setShowAddContentPrompt] = useState(false);

  const hasSectionContent = (section: Section): boolean => {
    if (section.type === "bullets") {
      return (
        section.title.trim().length > 0 ||
        section.items.some((item) => item.description.trim().length > 0)
      );
    }

    if (section.type === "accordion") {
      return (
        section.title.trim().length > 0 ||
        section.items.some(
          (item) =>
            item.title.trim().length > 0 || item.content.trim().length > 0,
        )
      );
    }

    return (
      section.title.trim().length > 0 ||
      section.items.some(
        (item) => item.label.trim().length > 0 || item.url.trim().length > 0,
      )
    );
  };
  useEffect(() => {
    const loadCourses = async () => {
      try {
        const data = await fetchCourses();
        setCourses(data);
      } catch {
        console.error("Failed to fetch courses");
      }
    };

    loadCourses();
  }, []);
  useEffect(() => {
    if (!selectedCourse) return;

    const loadIntro = async () => {
      try {
        setLoading(true);
        setSections([]);
        setCourseData(null);
        setShowAddContentPrompt(false);

        const data = await fetchCourseIntro(selectedCourse);

        // ✅ Always set course name
        const selectedCourseObj = courses.find(
          (course) => course._id === selectedCourse,
        );

        setCourseName(data?.courseId?.name || selectedCourseObj?.name || "");
        if (!data) {
          setSections([]);
          setShowAddContentPrompt(true);
          return;
        }

        setCourseData(data);

        const mappedSections: Section[] = [];

        /* 🔵 Bullet Sections */
        Object.keys(data)
          .filter((key) => key.startsWith("section_"))
          .sort((a, b) => Number(a.split("_")[1]) - Number(b.split("_")[1]))
          .forEach((key) => {
            const sec = data[key] as SectionData;
            if (!sec) return;
            mappedSections.push({
              id: key,
              type: "bullets",
              title: sec.title ?? "",
              items: (sec.pointers ?? []).map((p) => ({
                description: p?.value || "",
              })),
            });
          });

        /* 🟢 Accordion Sections */
        Object.keys(data)
          .filter((key) => key.startsWith("accordion_"))
          .sort((a, b) => Number(a.split("_")[1]) - Number(b.split("_")[1]))
          .forEach((key) => {
            const acc = data[key] as SectionData;
            if (!acc) return;
            mappedSections.push({
              id: key,
              type: "accordion",
              title: acc.title ?? "",
              items: (acc.pointers ?? []).map((p) => ({
                title: p?.title || "",
                content: p?.description || "",
              })),
            });
          });

        const filteredSections = mappedSections.filter(hasSectionContent);

        /* 🟣 Upload Files */
        const uploadFiles = data.uploadFiles as
          | { title: string; files: UploadFile[] }
          | undefined;

        if (uploadFiles?.files?.length) {
          filteredSections.push({
            id: "files",
            type: "cards",
            title: uploadFiles.title,
            items: uploadFiles.files.map((file) => ({
              label: file.nameOfFile,
              url: file.url?.startsWith("http")
                ? file.url
                : `${S3_BASE_URL}${file.url}`,
            })),
          });
        }

        const hasDescription =
          typeof data.description === "string" &&
          data.description.trim().length > 0;
        const hasAnySectionContent = filteredSections.some(hasSectionContent);

        if (!hasDescription && !hasAnySectionContent) {
          setShowAddContentPrompt(true);
          setSections([]);
          return;
        }

        setSections(filteredSections);
      } catch {
        setSections([]);
      } finally {
        setLoading(false);
      }
    };

    loadIntro();
  }, [selectedCourse, courses, S3_BASE_URL]);

  return (
    <div className="flex flex-col gap-7">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">Course Introduction</h2> 
        <CourseSelect value={selectedCourse} onChange={setSelectedCourse} />
      </div>

      {loading && (
        <p className="text-paragraph text-sm">Loading Course Introduction...</p>
      )}

      {!loading && selectedCourse && (
        <div className="flex justify-between gap-4 items-start">
          <div className="flex-1 space-y-3">
            <h3 className="text-Black text-xl md:text-2xl font-bold">
              {courseName}
            </h3>

            {showAddContentPrompt ? (
              <p className="text-paragraph text-sm">
                No content found.{" "}
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/course-introduction/edit/${selectedCourse}`)
                  }
                  className="text-primary_blue underline"
                >
                  Add content
                </button>
              </p>
            ) : courseData?.description ? (
              <p className="text-paragraph text-sm">
                {courseData.description as string}
              </p>
            ) : null}
          </div>

          {!showAddContentPrompt && (
            <Button
              onClick={() =>
                navigate(`/course-introduction/edit/${selectedCourse}`)
              }
              className="rounded-[10px] !text-xs font-medium !py-2"
            >
            Edit
          </Button>
          )
          }
        </div>
      )}

      <div className="flex flex-col gap-7">
        {sections.map((section) => (
          <SectionRenderer key={section.id} section={section} />
        ))}
      </div>
    </div>
  );
};

export default CourseIntroduction;
