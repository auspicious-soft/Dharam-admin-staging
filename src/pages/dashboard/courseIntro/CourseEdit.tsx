import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { BinMinusIn } from "iconoir-react";
import SuccessfullyIcon from "@/assets/successfully-icon.png";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import QuestionSuccessDialog from "@/components/dialogs/QuestionSuccessDialog";
import FileUploadInput from "@/components/reusableComponents/FileUploadInput";
import {
  fetchCourseIntro,
  saveCourseIntro,
  type Pointer,
  type UploadFile,
  type SectionData,
} from "@/components/CourseIntroduction/fetchCourseIntro";
import { fetchCourses } from "@/components/Courses/coursesApi";
import { CourseType } from "@/components/Courses/courseType";
import API from "@/services/api";

/** Payload sent to POST /admin/course-intro/:id */
interface CourseIntroPayload {
  description: string;
  uploadFiles?: {
    title: string;
    files: Omit<UploadFile, never>[];
  };
  [key: string]: unknown;
}

interface BulletPoint {
  id: string;
  text: string;
}

interface BulletSection {
  id: string;
  title: string;
  points: BulletPoint[];
}

interface AccordionItem {
  id: string;
  question: string;
  description: string;
}

interface Accordion {
  id: string;
  title: string;
  items: AccordionItem[];
}

interface FileUpload {
  id: string;
  fileName: string;
  fileType: string;
  file: File | null;
  videoUrl: string;
}

interface UploadSection {
  id: string;
  title: string;
  files: FileUpload[];
}

const CourseEdit = () => {
  const { courseId: paramCourseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const S3_BASE_URL = import.meta.env.VITE_AWS_BUCKET_PATH;

  const [selectedCourse, setSelectedCourse] = useState(paramCourseId ?? "");
  const [courseName, setCourseName] = useState("");
  const [courseDescription, setCourseDescription] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [bulletSections, setBulletSections] = useState<BulletSection[]>([]);
  const [accordions, setAccordions] = useState<Accordion[]>([]);
  const [uploadSections, setUploadSections] = useState<UploadSection[]>([]);
  const [courses, setCourses] = useState<CourseType[]>([]);
  const [originalFields, setOriginalFields] = useState<{
    accordionKeys: string[];
    bulletKeys: string[];
  }>({ accordionKeys: [], bulletKeys: [] });

  const uploadFileToS3 = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);

    const res = await API.post("/admin/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    const key = res.data?.data?.key as string | undefined;
    if (!key) {
      throw new Error("File upload failed");
    }
    return key;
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

  // ─── Load existing data ───────────────────────────────────────────────────
  useEffect(() => {
    if (!selectedCourse) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setCourseName("");
        setCourseDescription("");
        setBulletSections([]);
        setAccordions([]);
        setUploadSections([]);

        const data = await fetchCourseIntro(selectedCourse);

        // Always set course name if possible
        const selectedCourseObj = courses.find(
          (course) => course._id === selectedCourse,
        );

        setCourseName(data?.courseId?.name || selectedCourseObj?.name || "");

        if (!data || Object.keys(data).length === 0) {
          // set default sections
          setOriginalFields({ accordionKeys: [], bulletKeys: [] });
          setBulletSections([
            {
              id: Date.now().toString(),
              title: "",
              points: [{ id: `${Date.now()}-1`, text: "" }],
            },
          ]);

          setAccordions([
            {
              id: Date.now().toString(),
              title: "",
              items: [
                {
                  id: `${Date.now()}-1`,
                  question: "",
                  description: "",
                },
              ],
            },
          ]);

          setUploadSections([
            {
              id: "files",
              title: "",
              files: [
                {
                  id: `${Date.now()}`,
                  fileName: "",
                  fileType: "PDF",
                  file: null,
                  videoUrl: "",
                },
              ],
            },
          ]);

          return;
        }
        setCourseDescription((data.description as string) ?? "");

        // Bullet sections — supports unlimited section_1, section_2, section_N
        const loadedBullets: BulletSection[] = Object.keys(data)
          .filter((k) => k.startsWith("section_"))
          .sort((a, b) => Number(a.split("_")[1]) - Number(b.split("_")[1]))
          .map((key) => {
            const sec = data[key] as SectionData;
            if (!sec) {
              return null;
            }
            return {
              id: key,
              title: sec?.title ?? "",
              points: (sec?.pointers ?? []).map((p: Pointer, i: number) => ({
                id: `${key}-${i}`,
                text: p.value ?? "",
              })),
            };
          })
          .filter(
            (sec): sec is BulletSection =>
              sec !== null &&
              (sec.title.trim().length > 0 ||
                sec.points.some((point) => point.text.trim().length > 0)),
          );

        if (loadedBullets.length > 0) {
          setBulletSections(loadedBullets);
        } else {
          setBulletSections([
            {
              id: Date.now().toString(),
              title: "",
              points: [{ id: `${Date.now()}-1`, text: "" }],
            },
          ]);
        }

        // Accordions — supports unlimited accordion_1, accordion_2, accordion_N
        const loadedAccordions: Accordion[] = Object.keys(data)
          .filter((k) => k.startsWith("accordion_"))
          .sort((a, b) => Number(a.split("_")[1]) - Number(b.split("_")[1]))
          .map((key) => {
            const acc = data[key] as SectionData;
            return {
              id: key,
              title: acc?.title ?? "",
              items: (acc?.pointers ?? []).map((p: Pointer, i: number) => ({
                id: `${key}-${i}`,
                question: p.title ?? "",
                description: p.description ?? "",
              })),
            };
          })
          .filter(
            (acc) =>
              acc.title.trim().length > 0 ||
              acc.items.some(
                (item) =>
                  item.question.trim().length > 0 ||
                  item.description.trim().length > 0,
              ),
          );

        const allAccordionKeys = Object.keys(data).filter((k) =>
          k.startsWith("accordion_"),
        );
        const allBulletKeys = Object.keys(data).filter((k) =>
          k.startsWith("section_"),
        );
        setOriginalFields({
          accordionKeys: allAccordionKeys,
          bulletKeys: allBulletKeys,
        });

        if (loadedAccordions.length > 0) {
          setAccordions(loadedAccordions);
        } else {
          setAccordions([
            {
              id: Date.now().toString(),
              title: "",
              items: [
                {
                  id: `${Date.now()}-1`,
                  question: "",
                  description: "",
                },
              ],
            },
          ]);
        }

        // Upload files
        const uploadFiles = data.uploadFiles as
          | { title: string; files: UploadFile[] }
          | undefined;

        if (uploadFiles && uploadFiles.files?.length > 0) {
          setUploadSections([
            {
              id: "files",
              title: uploadFiles.title ?? "",
              files: (uploadFiles.files ?? []).map(
                (f: UploadFile, i: number) => ({
                  id: `files-${i}`,
                  fileName: f.nameOfFile ?? "",
                  fileType: f.type ?? "PDF",
                  file: null,
                  videoUrl: f.url ?? "",
                }),
              ),
            },
          ]);
        } else {
          setUploadSections([
            {
              id: "files",
              title: "",
              files: [
                {
                  id: `${Date.now()}`,
                  fileName: "",
                  fileType: "PDF",
                  file: null,
                  videoUrl: "",
                },
              ],
            },
          ]);
        }
      } catch (err) {
        console.error("Failed to load course intro:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [selectedCourse, courses]);

  // ─── Sync URL param → selectedCourse ─────────────────────────────────────
  useEffect(() => {
    if (paramCourseId) setSelectedCourse(paramCourseId);
  }, [paramCourseId]);

  // ─── Build payload & save ─────────────────────────────────────────────────
  const handleSaveChanges = async () => {
    if (!selectedCourse) return;

    const normalizedDescription = courseDescription.trim();
    if (!normalizedDescription) {
      setFormError("Course description is required.");
      return;
    }

    // Only the course description is mandatory for this form.
    const normalizedBulletSections = bulletSections.map((sec) => ({
      title: sec.title.trim(),
      points: sec.points.map((p) => p.text.trim()),
    }));

    const normalizedAccordions = accordions.map((acc) => ({
      title: acc.title.trim(),
      items: acc.items.map((item) => ({
        question: item.question.trim(),
        description: item.description.trim(),
      })),
    }));

    const normalizedFiles = uploadSections.flatMap((sec) =>
      sec.files.map((f) => ({
        nameOfFile: f.fileName.trim(),
        type: f.fileType,
        url: f.videoUrl.trim(),
        file: f.file,
      })),
    );

    try {
      setFormError("");
      setSaving(true);

      const payload: CourseIntroPayload = {
        description: normalizedDescription,
      };

      // Bullet sections → section_1, section_2 …
      normalizedBulletSections.forEach((sec, idx) => {
        payload[`section_${idx + 1}`] = {
          title: sec.title,
          pointers: sec.points.map((text) => ({ value: text })),
        };
      });

      // Remove deleted sections by setting them to null
      originalFields.bulletKeys.forEach((key) => {
        const idx = Number(key.split("_")[1]);
        if (idx > normalizedBulletSections.length) {
          payload[key] = null;
        }
      });

      // Accordions → accordion_1, accordion_2 …
      normalizedAccordions.forEach((acc, idx) => {
        payload[`accordion_${idx + 1}`] = {
          title: acc.title,
          pointers: acc.items.map((item) => ({
            title: item.question,
            description: item.description,
          })),
        };
      });

      // Remove deleted accordions by setting them to null
      originalFields.accordionKeys.forEach((key) => {
        const idx = Number(key.split("_")[1]);
        if (idx > normalizedAccordions.length) {
          payload[key] = null;
        }
      });

      console.log("Saving payload:", JSON.stringify(payload, null, 2));

      // Upload files to S3 and send keys to backend
      const allFiles = normalizedFiles.filter(
        (f) => f.file instanceof File || f.url.length > 0,
      );

      if (allFiles.length > 0) {
        const uploadTitle = uploadSections[0]?.title.trim() ?? "";

        const uploadedFiles = (
          await Promise.all(
            allFiles.map(async (f) => {
              if (f.file instanceof File) {
                const key = await uploadFileToS3(f.file);
                return {
                  nameOfFile: f.nameOfFile || f.file.name,
                  type: f.type,
                  url: key,
                } as UploadFile;
              }

              if (f.url?.trim()) {
                return {
                  nameOfFile: f.nameOfFile,
                  type: f.type,
                  url: f.url.trim(),
                } as UploadFile;
              }

              return null;
            }),
          )
        ).filter(Boolean) as UploadFile[];

        if (uploadedFiles.length > 0) {
          payload["uploadFiles"] = {
            title: uploadTitle,
            files: uploadedFiles,
          };
        }
      }

      await saveCourseIntro(selectedCourse, payload);

      setIsDialogOpen(true);
    } catch (err) {
      console.error("Failed to save course intro:", err);
      setFormError("Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    navigate("/course-introduction");
  };

  // ─── Bullet helpers ───────────────────────────────────────────────────────
  const addBulletSection = () => {
    setBulletSections([
      ...bulletSections,
      {
        id: Date.now().toString(),
        title: "",
        points: [{ id: `${Date.now()}-1`, text: "" }],
      },
    ]);
  };

  const removeBulletSection = (sectionId: string) =>
    setBulletSections(bulletSections.filter((s) => s.id !== sectionId));

  const updateSectionTitle = (sectionId: string, title: string) =>
    setBulletSections(
      bulletSections.map((s) => (s.id === sectionId ? { ...s, title } : s)),
    );

  const addBulletPoint = (sectionId: string) =>
    setBulletSections(
      bulletSections.map((s) =>
        s.id === sectionId
          ? { ...s, points: [...s.points, { id: `${Date.now()}`, text: "" }] }
          : s,
      ),
    );

  const removeBulletPoint = (sectionId: string, pointId: string) =>
    setBulletSections(
      bulletSections.map((s) =>
        s.id === sectionId
          ? { ...s, points: s.points.filter((p) => p.id !== pointId) }
          : s,
      ),
    );

  const updateBulletPoint = (
    sectionId: string,
    pointId: string,
    text: string,
  ) =>
    setBulletSections(
      bulletSections.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              points: s.points.map((p) =>
                p.id === pointId ? { ...p, text } : p,
              ),
            }
          : s,
      ),
    );

  // ─── Accordion helpers ────────────────────────────────────────────────────
  const addAccordion = () =>
    setAccordions([
      ...accordions,
      {
        id: Date.now().toString(),
        title: "",
        items: [{ id: `${Date.now()}-1`, question: "", description: "" }],
      },
    ]);

  const removeAccordion = (id: string) =>
    setAccordions(accordions.filter((a) => a.id !== id));

  const updateAccordionTitle = (id: string, title: string) =>
    setAccordions(accordions.map((a) => (a.id === id ? { ...a, title } : a)));

  const addAccordionItem = (accordionId: string) =>
    setAccordions(
      accordions.map((a) =>
        a.id === accordionId
          ? {
              ...a,
              items: [
                ...a.items,
                { id: `${Date.now()}`, question: "", description: "" },
              ],
            }
          : a,
      ),
    );

  const removeAccordionItem = (accordionId: string, itemId: string) =>
    setAccordions(
      accordions.map((a) =>
        a.id === accordionId
          ? { ...a, items: a.items.filter((i) => i.id !== itemId) }
          : a,
      ),
    );

  const updateAccordionItem = (
    accordionId: string,
    itemId: string,
    field: "question" | "description",
    value: string,
  ) =>
    setAccordions(
      accordions.map((a) =>
        a.id === accordionId
          ? {
              ...a,
              items: a.items.map((i) =>
                i.id === itemId ? { ...i, [field]: value } : i,
              ),
            }
          : a,
      ),
    );

  // ─── Upload helpers ───────────────────────────────────────────────────────
  const updateUploadSectionTitle = (sectionId: string, title: string) =>
    setUploadSections(
      uploadSections.map((s) => (s.id === sectionId ? { ...s, title } : s)),
    );

  const addFileUpload = (sectionId: string) =>
    setUploadSections(
      uploadSections.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              files: [
                ...s.files,
                {
                  id: `${Date.now()}`,
                  fileName: "",
                  fileType: "PDF",
                  file: null,
                  videoUrl: "",
                },
              ],
            }
          : s,
      ),
    );

  const removeFileUpload = (sectionId: string, fileId: string) =>
    setUploadSections(
      uploadSections.map((s) =>
        s.id === sectionId
          ? { ...s, files: s.files.filter((f) => f.id !== fileId) }
          : s,
      ),
    );

  const clearUploadedFile = (sectionId: string, fileId: string) =>
    setUploadSections(
      uploadSections.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              files: s.files.map((f) =>
                f.id === fileId ? { ...f, file: null, videoUrl: "" } : f,
              ),
            }
          : s,
      ),
    );

  const updateFileUpload = (
    sectionId: string,
    fileId: string,
    field: "fileName" | "fileType" | "videoUrl" | "file",
    value: string | File | null,
  ) =>
    setUploadSections(
      uploadSections.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              files: s.files.map((f) =>
                f.id === fileId
                  ? field === "fileType"
                    ? {
                        ...f,
                        fileType: value as string,
                        file: null,
                        videoUrl: "",
                      }
                    : { ...f, [field]: value }
                  : f,
              ),
            }
          : s,
      ),
    );

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">Course Introduction</h2>

        <CourseSelect
          value={selectedCourse}
          onChange={(val) => {
            setSelectedCourse(val);
            navigate(`/course-introduction/edit/${val}`);
          }}
        />
      </div>

      {loading && (
        <p className="text-paragraph text-sm">Loading course data…</p>
      )}

      {/* Primary Introduction */}
      <div className="flex flex-col gap-2">
        <h4 className="justify-start text-gray-700 text-sm font-normal">
          Primary Introduction
        </h4>
        <div className="p-4 bg-blue-50 rounded-[20px] space-y-4">
          <Input
            id="course"
            type="text"
            placeholder="Name of Course"
            value={courseName}
            readOnly
            className="bg-slate-50"
          />
          <label htmlFor="description" className="text-sm font-medium mt-4 text-gray-700">
            Description of the course <span className="text-red-500">*</span>
          <Textarea
            id="description"
            placeholder="Description of the course"
            value={courseDescription}
            onChange={(e) => setCourseDescription(e.target.value)}
            rows={4}
            className="bg-white"
            />
            </label>
        </div>
      </div>

      {/* Bullet Points Sections */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <h4 className="justify-start text-gray-700 text-sm font-normal">
            Bullet Points
          </h4>
          <button
            onClick={addBulletSection}
            className="text-sm text-blue-600 underline"
          >
            + Add New Bullet Points Section
          </button>
        </div>

        {bulletSections.map((section, sectionIndex) => (
          <div key={section.id} className="flex flex-col gap-2">
            <div className="flex justify-between items-start w-full mt-5">
              <h4 className="justify-start text-gray-700 text-sm font-normal">
                Bullet Points{" "}
                {bulletSections.length > 1 ? `(${sectionIndex + 1})` : ""}
              </h4>
              {bulletSections.length > 1 && (
                <button
                  onClick={() => removeBulletSection(section.id)}
                  className="text-sm text-[#f50927] underline"
                >
                  Remove
                </button>
              )}
            </div>
            <div className="p-4 bg-blue-50 rounded-[20px] space-y-4">
              <Input
                type="text"
                placeholder="Title of section"
                value={section.title}
                onChange={(e) => updateSectionTitle(section.id, e.target.value)}
                className="bg-white"
              />
              <div className="space-y-3 lg:pl-7">
                {section.points.map((point) => (
                  <div key={point.id} className="flex items-center gap-2">
                    <Input
                      type="text"
                      placeholder={`Bullet point ${section.points.indexOf(point) + 1}`}
                      value={point.text}
                      onChange={(e) =>
                        updateBulletPoint(section.id, point.id, e.target.value)
                      }
                      className="bg-white"
                    />
                    {section.points.length > 1 && (
                      <button
                        onClick={() => removeBulletPoint(section.id, point.id)}
                        className="p-2 bg-[#f50927] rounded-md text-white transition-colors"
                      >
                        <BinMinusIn className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => addBulletPoint(section.id)}
                  className="text-blue-600 underline text-sm"
                >
                  + Add New
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Accordions Section */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <h4 className="justify-start text-gray-700 text-sm font-normal">
            Accordions
          </h4>
          <button
            onClick={addAccordion}
            className="text-sm text-blue-600 underline"
          >
            + Add New Accordians Section
          </button>
        </div>

        {accordions.map((accordion, accordionIndex) => (
          <div key={accordion.id} className="flex flex-col gap-2">
            <div className="flex justify-between items-start w-full mt-5">
              <h4 className="justify-start text-gray-700 text-sm font-normal">
                Accordions{" "}
                {accordions.length > 1 ? `(${accordionIndex + 1})` : ""}
              </h4>
              {accordions.length > 1 && (
                <button
                  onClick={() => removeAccordion(accordion.id)}
                  className="text-sm text-[#f50927] underline"
                >
                  Remove
                </button>
              )}
            </div>
            <div className="p-4 bg-blue-50 rounded-[20px] space-y-4">
              <Input
                type="text"
                placeholder="Title of section"
                value={accordion.title}
                onChange={(e) =>
                  updateAccordionTitle(accordion.id, e.target.value)
                }
                className="bg-white"
              />
              <div className="space-y-3 lg:pl-7">
                {accordion.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-3 p-3 bg-white rounded-lg"
                  >
                    <div className="flex items-end gap-2">
                      <div className="flex-1 space-y-3">
                        <Input
                          type="text"
                          placeholder="Question"
                          value={item.question}
                          onChange={(e) =>
                            updateAccordionItem(
                              accordion.id,
                              item.id,
                              "question",
                              e.target.value,
                            )
                          }
                        />
                        <Textarea
                          placeholder="Description"
                          value={item.description}
                          onChange={(e) =>
                            updateAccordionItem(
                              accordion.id,
                              item.id,
                              "description",
                              e.target.value,
                            )
                          }
                          rows={4}
                        />
                      </div>
                      {accordion.items.length > 1 && (
                        <button
                          onClick={() =>
                            removeAccordionItem(accordion.id, item.id)
                          }
                          className="p-2 bg-[#f50927] rounded-md text-white transition-colors"
                        >
                          <BinMinusIn className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => addAccordionItem(accordion.id)}
                  className="text-blue-600 underline text-sm"
                >
                  + Add New
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Upload Files Section */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <h4 className="justify-start text-gray-700 text-sm font-normal">
            Upload Files
          </h4>
        </div>

        {uploadSections.map((section, sectionIndex) => (
          <div key={section.id} className="flex flex-col gap-2">
            {sectionIndex > 0 && (
              <div className="flex justify-between items-start w-full mt-5">
                <h4 className="justify-start text-gray-700 text-sm font-normal">
                  Upload Files
                </h4>
              </div>
            )}
            <div className="p-4 bg-blue-50 rounded-[20px] space-y-4">
              <Input
                type="text"
                placeholder="Title of section"
                value={section.title}
                onChange={(e) =>
                  updateUploadSectionTitle(section.id, e.target.value)
                }
                className="bg-white"
              />
              <div className="space-y-3 lg:pl-7">
                {section.files.map((fileUpload) => (
                  <div
                    key={fileUpload.id}
                    className="flex items-end lg:items-center gap-2 p-2 lg:p-4 bg-white rounded-lg w-full"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1">
                      <Input
                        type="text"
                        placeholder="Name of file"
                        value={fileUpload.fileName}
                        onChange={(e) =>
                          updateFileUpload(
                            section.id,
                            fileUpload.id,
                            "fileName",
                            e.target.value,
                          )
                        }
                      />
                      <Select
                        value={fileUpload.fileType}
                        onValueChange={(value) =>
                          updateFileUpload(
                            section.id,
                            fileUpload.id,
                            "fileType",
                            value,
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select file type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PDF">PDF</SelectItem>
                          <SelectItem value="Video">Video</SelectItem>
                        </SelectContent>
                      </Select>

                      {fileUpload.fileType === "Video" && (
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <FileUploadInput
                              placeholder="Select"
                              accept="video/*"
                              value={
                                fileUpload.file
                                  ? fileUpload.file.name
                                  : fileUpload.videoUrl &&
                                      !fileUpload.videoUrl.startsWith("http")
                                    ? `${S3_BASE_URL}${fileUpload.videoUrl}`
                                    : ""
                              }
                              onFileChange={(file) =>
                                updateFileUpload(
                                  section.id,
                                  fileUpload.id,
                                  "file",
                                  file ?? null,
                                )
                              }
                            />
                          </div>
                          {/* <button
                            type="button"
                            onClick={() =>
                              clearUploadedFile(section.id, fileUpload.id)
                            }
                            disabled={
                              !(fileUpload.file instanceof File) &&
                              !fileUpload.videoUrl.trim()
                            }
                            className="p-2 bg-[#f50927] rounded-md text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label="Remove selected file"
                            title="Remove selected file"
                          >
                            <BinMinusIn className="w-3 h-3" />
                          </button> */}
                        </div>
                      )}

                      {fileUpload.fileType === "PDF" && (
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <FileUploadInput
                              placeholder="Select"
                              accept="application/pdf,.pdf"
                              value={
                                fileUpload.file
                                  ? fileUpload.file.name
                                  : fileUpload.videoUrl &&
                                      !fileUpload.videoUrl.startsWith("http")
                                    ? `${S3_BASE_URL}${fileUpload.videoUrl}`
                                  : ""
                              }
                              onFileChange={(file) =>
                                updateFileUpload(
                                  section.id,
                                  fileUpload.id,
                                  "file",
                                  file ?? null,
                                )
                              }
                            />
                          </div>
                          {/* <button
                            type="button"
                            onClick={() =>
                              clearUploadedFile(section.id, fileUpload.id)
                            }
                            disabled={
                              !(fileUpload.file instanceof File) &&
                              !fileUpload.videoUrl.trim()
                            }
                            className="p-2 bg-[#f50927] rounded-md text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label="Remove selected file"
                            title="Remove selected file"
                          >
                            <BinMinusIn className="w-3 h-3" />
                          </button> */}
                        </div>
                      )}
                    </div>
                    {section.files.length > 1 && (
                      <button
                        onClick={() =>
                          removeFileUpload(section.id, fileUpload.id)
                        }
                        className="p-2 bg-[#f50927] rounded-md text-white transition-colors"
                      >
                        <BinMinusIn className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  onClick={() => addFileUpload(section.id)}
                  className="text-blue-600 underline text-sm"
                >
                  + Add New
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pt-2 max-w-xl ml-auto w-full">
        <Button
          variant="outline"
          onClick={() => navigate("/course-introduction")}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          className="w-full"
          onClick={handleSaveChanges}
          disabled={saving || !selectedCourse}
        >
          {saving ? "Saving…" : "Save Changes"}
        </Button>
      </div>
      {formError && (
        <p className="text-destructive text-sm text-right">{formError}</p>
      )}

      <QuestionSuccessDialog
        open={isDialogOpen}
        onClose={handleDialogClose}
        icon={SuccessfullyIcon}
        title="Saved Successfully"
      />
    </div>
  );
};

export default CourseEdit;
