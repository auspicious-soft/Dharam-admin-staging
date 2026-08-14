import { Button } from "@/components/ui/button";
import React, { useEffect, useState } from "react";
import {
  fetchCourses,
  deleteCourse,
  updateCourseOrder,
} from "@/components/Courses/coursesApi";
import AddCourseDialog from "@/components/Courses/AddCourseDialog";
import { CourseType } from "@/components/Courses/courseType";
import ConfirmDialog from "@/components/dialogs/ConfirmDialog";
import { toast } from "sonner";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const getApiErrorMessage = (err: unknown, fallback: string): string => {
  if (typeof err === "object" && err !== null && "response" in err) {
    const response = (err as { response?: { data?: { message?: unknown } } })
      .response;
    const backendMessage = response?.data?.message;
    if (
      typeof backendMessage === "string" &&
      backendMessage.trim().length > 0
    ) {
      return backendMessage;
    }
  }

  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }

  return fallback;
};

interface SortableCourseCardProps {
  course: CourseType;
  s3BaseUrl: string;
  onDelete: (course: CourseType) => void;
  onEdit: (course: CourseType) => void;
  disabled?: boolean;
}

const SortableCourseCard: React.FC<SortableCourseCardProps> = ({
  course,
  s3BaseUrl,
  onDelete,
  onEdit,
  disabled = false,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: course._id,
    disabled,
  });

  const isInactive = course.status === "INACTIVE";

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`p-3 pb-5 rounded-lg inline-flex flex-col justify-start items-start gap-5 relative ${
        isInactive ? "bg-[#0F1C2F]" : "bg-[#DBE8FB]"
      } ${isDragging ? "opacity-80 ring-2 ring-primary_blue" : ""}`}
    >
      <div
        className="left-3 top-2.5 absolute bg-white rounded-[66px] outline outline-1 outline-offset-[-1px] outline-Stroke outline-[#EDF1F3] inline-flex justify-center items-center px-3 py-2 cursor-grab active:cursor-grabbing text-xs font-medium text-black z-10"
        {...attributes}
        {...listeners}
      >
        Drag
      </div>

      {isInactive && (
        <div className="px-[18px] py-2 right-3 top-2.5 absolute bg-white rounded-[66px] outline outline-1 outline-offset-[-1px] outline-Stroke outline-[#EDF1F3] inline-flex justify-center items-center z-10">
          <div className="justify-start text-black text-xs font-medium">
            Inactive
          </div>
        </div>
      )}

      <img
        src={
          course.image?.startsWith("https")
            ? course.image
            : `${s3BaseUrl}${course.image}`
        }
        alt={course.name}
        className="w-full rounded-sm h-36 md:h-40 object-cover"
      />
      <div className="self-stretch inline-flex justify-between items-center">
        <h3
          className={`justify-start text-lg font-bold capitalize ${
            isInactive ? "text-white" : "text-black"
          }`}
        >
          {course.name}
        </h3>

        <div className="py-1 px-3 bg-white rounded-lg inline-flex flex-col justify-start items-center gap-[3.90px]">
          <div className="justify-start text-primary_blue text-base font-semibold leading-[29.24px]">
            #{course.order}
          </div>
        </div>
      </div>

      <div className="self-stretch inline-flex justify-start items-start gap-2.5">
        <Button
          variant="destructive"
          className="!py-2.5 w-full !border-[#DBE8FB] !border "
          onClick={() => onDelete(course)}
          disabled={disabled}
        >
          Delete
        </Button>
        <Button
          className="!py-2.5 w-full !border-[#DBE8FB] !border "
          onClick={() => onEdit(course)}
          disabled={disabled}
        >
          Edit
        </Button>
      </div>
    </div>
  );
};

const Courses: React.FC = () => {
  const [courses, setCourses] = useState<CourseType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState<boolean>(false);
  const [courseDialogOpen, setCourseDialogOpen] = useState<boolean>(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<boolean>(false);
  const [selectedCourse, setSelectedCourse] = useState<CourseType | null>(null);
  const S3_BASE_URL = import.meta.env.VITE_AWS_BUCKET_PATH;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );

  const loadCourses = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchCourses();
      const sorted = [...data].sort((a, b) => a.order - b.order);
      setCourses(sorted);
    } catch (error) {
      const message = getApiErrorMessage(error, "Failed to load courses.");
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const handleAdd = () => {
    setSelectedCourse(null);
    setCourseDialogOpen(true);
  };

  const handleEdit = (course: CourseType) => {
    setSelectedCourse(course);
    setCourseDialogOpen(true);
  };

  const handleDeleteClick = (course: CourseType) => {
    setSelectedCourse(course);
    setDeleteDialogOpen(true);
  };

  const onDelete = async () => {
    if (!selectedCourse) return;
    try {
      await deleteCourse(selectedCourse._id);
      await loadCourses();
      setCourses((prev) => prev.filter((c) => c._id !== selectedCourse._id));
      toast.success("Course deleted successfully.");
    } catch (error) {
      console.error("Failed to delete course", error);
      toast.error(getApiErrorMessage(error, "Failed to delete course."));
    } finally {
      setSelectedCourse(null);
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const fromId = String(active.id);
    const toId = String(over.id);

    const oldIndex = courses.findIndex((c) => c._id === fromId);
    const newIndex = courses.findIndex((c) => c._id === toId);

    if (oldIndex < 0 || newIndex < 0) return;

    const fromCourse = courses[oldIndex];
    const toCourse = courses[newIndex];
    const previousCourses = [...courses];

    setCourses((prev) => {
      const updated = [...prev];
      [updated[oldIndex], updated[newIndex]] = [
        updated[newIndex],
        updated[oldIndex],
      ];
      return updated;
    });

    try {
      setIsReordering(true);
      await updateCourseOrder(
        fromCourse._id,
        fromCourse.order,
        toCourse._id,
        toCourse.order,
      );
      await loadCourses();
      toast.success("Course order updated successfully.");
    } catch (error) {
      setCourses(previousCourses);
      toast.error(getApiErrorMessage(error, "Failed to update course order."));
    } finally {
      setIsReordering(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between gap-4 items-center ">
        <h2 className="justify-start text-2xl font-bold ">Courses</h2>
        <div className="flex flex-wrap flex-1 w-full gap-2 lg:gap-4 justify-end">
          <Button
            variant="secondary"
            className="h-[44px]"
            onClick={handleAdd}
            disabled={isReordering}
          >
            Add A New Course
          </Button>
        </div>
      </div>
      {loading && (
        <p className="text-paragraph text-sm text-center py-8">
          Loading courses...
        </p>
      )}
      {error && <p className="text-paragraph text-center py-8">{error}</p>}

      {!loading && !error && courses.length === 0 && (
        <p className="text-paragraph text-sm text-center py-8">
          No courses found. Add a new course to get started.
        </p>
      )}

      {!loading && !error && courses.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={courses.map((course) => course._id)}
            strategy={rectSortingStrategy}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.map((course) => (
                <SortableCourseCard
                  key={course._id}
                  course={course}
                  s3BaseUrl={S3_BASE_URL}
                  onDelete={handleDeleteClick}
                  onEdit={handleEdit}
                  disabled={isReordering}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
      <AddCourseDialog
        open={courseDialogOpen}
        setOpen={setCourseDialogOpen}
        editData={selectedCourse}
        onSuccess={loadCourses}
      />
      <ConfirmDialog
        open={deleteDialogOpen}
        title="Delete course?"
        description="Are you sure you want to delete this course? This action cannot be undone."
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={onDelete}
      />
    </div>
  );
};

export default Courses;
