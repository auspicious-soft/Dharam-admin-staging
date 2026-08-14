import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Module } from "@/components/applicationSupport/applicationtypes";
import { useNavigate } from "react-router-dom";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import { ApplicationModuleSection } from "@/components/applicationSupport/ApplicationModuleSection";
import API from "@/services/api";
import { toast } from "sonner";

interface ApiFile {
  _id: string;
  fileName: string;
  fileType: string;
  fileLink: string;
}

interface ApiModule {
  _id: string;
  courseId: string;
  name: string;
  price: number;
  data: ApiFile[];
}

interface ApiResponse {
  success: boolean;
  message: string;
  data: ApiModule[];
}

const ApplicationSupport = () => {
  const navigate = useNavigate();
  const [selectedCourse, setSelectedCourse] = useState("");
  const [modules, setModules] = useState<Module[]>([]);
  const [rawModules, setRawModules] = useState<ApiModule[]>([]); // ✅ keep raw data for edit
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedCourse) return;

    const fetchData = async () => {
      try {
        setLoading(true);

        const res = await API.get<ApiResponse>(
          `/admin/application-support/${selectedCourse}`,
        );

        setRawModules(res.data.data); // ✅ store raw for passing to edit

        const formatted: Module[] = res.data.data.map((item) => ({
          id: item._id,
          title: item.name,
          items: item.data.map((file) => ({
            id: file._id,
            title: file.fileName,
            type: file.fileType?.toUpperCase() === "VIDEO" ? "video" : "pdf",
          })),
        }));

        setModules(formatted);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load application support modules.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedCourse]);

  // ✅ navigate to edit and pass full module data via state
  const handleEditModule = (moduleId: string) => {
    const raw = rawModules.find((m) => m._id === moduleId);
    if (!raw) return;
    navigate(`/application-support/edit-application-support/${moduleId}`, {
      state: { moduleData: raw },
    });
  };

  const handleDeleteModule = async (id: string) => {
    try {
      await API.delete(`/admin/application-support/${id}`);
      setModules((prev) => prev.filter((m) => m.id !== id));
       toast.success("Module deleted successfully.");
    } catch (error) {
      console.error("Delete failed", error);
      toast.error("Failed to delete module.");
    }
  };

  const handleDeleteItem = async (moduleId: string, childId: string) => {
    try {
      await API.patch(
        `/admin/application-support/${moduleId}?childId=${childId}`,
      );
      setModules((prev) =>
        prev.map((module) =>
          module.id === moduleId
            ? {
                ...module,
                items: module.items.filter((item) => item.id !== childId),
              }
            : module,
        ),
      );
     toast.success("Item deleted successfully.");
    } catch (error) {
      console.error("Child delete failed", error);
      toast.error("Failed to delete item."); 
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-between flex-col lg:flex-row gap-4 items-center">
        <h2 className="text-2xl font-bold w-full lg:w-auto">
          Application Support
        </h2>

        <div className="flex flex-wrap flex-1 w-full gap-2 lg:gap-4 lg:justify-end">
          <CourseSelect value={selectedCourse} onChange={setSelectedCourse} />
          <Button
            variant="secondary"
            className="h-[44px]"
            onClick={() =>
              navigate("/application-support/add-application-support")
            }
          >
            Add New
          </Button>
        </div>
      </div>

      {loading && <p className="text-paragraph text-sm">Loading...</p>}
      {!loading && modules.length === 0 && selectedCourse && (
        <p className="text-paragraph text-sm">No application support found.</p>
      )}
      {!loading &&
        modules.map((module, index) => (
          <ApplicationModuleSection
            key={module.id}
            module={module}
            defaultOpen={index === 0}
            onEditModule={handleEditModule} 
            onDeleteModule={handleDeleteModule}
            onDeleteItem={(childId) => handleDeleteItem(module.id, childId)}
          />
        ))}
    </div>
  );
};

export default ApplicationSupport;
