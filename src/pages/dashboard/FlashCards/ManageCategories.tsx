import ManageCategoriesTable from "@/components/flashCards/manageCategories/ManageCategoriesTable";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import React, { useCallback, useEffect, useState } from "react";
import { type FileItem } from "@/components/flashCards/manageCategories/manageCategories.data";
import { Button } from "@/components/ui/button";
import ManageCategoriesDialog from "@/components/flashCards/manageCategories/ManageCategoriesDialog";
import TableSearch from "@/components/reusableComponents/TableSearch";
import API from "@/services/api";
import { toast } from "sonner";

type CategoryApiItem = {
  _id: string;
  courseId: string;
  categoryName: string;
  price: number;
  status: string;
  flashcardCount: number | string;
  order: number;
  createdAt: string;
  updatedAt: string;
};

const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: unknown } } }
    ).response;
    const backendMessage = response?.data?.message;
    if (typeof backendMessage === "string" && backendMessage.trim().length > 0) {
      return backendMessage;
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
};

const ManageCategories = () => {
  const [open, setOpen] = useState(false);
  const [editData, setEditData] = useState<FileItem | null>(null);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [search, setSearch] = useState("");

  const [categories, setCategories] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [isReordering, setIsReordering] = useState(false);

  const handleAddNew = () => {
    setEditData(null);
    setOpen(true);
  };

  const handleEdit = (rowData: FileItem) => {
    // console.log("editData being set:", rowData);
    setEditData(rowData);
    setOpen(true);
  };

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    if (!selectedCourse) return;

    try {
      setLoading(true);

      const res = await API.get(
        `/admin/flashcard-category?courseId=${selectedCourse}`,
      );

      const formattedData: FileItem[] = res.data.data.map(
        (item: CategoryApiItem) => ({
          id: item._id,
          courseId: item.courseId,
          nameCategory: item.categoryName,
          numberFlashCards: Number(item.flashcardCount) || 0,
          price: item.price?.toString() || "0",
          order: item.order ?? 0,
        }),
      );

      setCategories(formattedData.sort((a, b) => a.order - b.order));
    } catch (error) {
      console.error(error);
      toast.error(getApiErrorMessage(error, "Failed to fetch categories."));
      setCategories([]);
    } finally {
      setLoading(false);
      setHasFetched(true);
    }
  }, [selectedCourse]);
  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

   // Delete categories
  const handleDelete = async (id: string) => {
    try {
      await API.delete(`/admin/flashcard-category?id=${id}`);
      fetchCategories(); 
    } catch (error) {
      console.error(error);
      toast.error(getApiErrorMessage(error, "Failed to delete category."));
    }
  };

  const handleReorder = async (activeId: string, overId: string) => {
    if (!selectedCourse) {
      return;
    }

    const orderedCategories = [...categories].sort((a, b) => a.order - b.order);
    const fromItem = orderedCategories.find((item) => item.id === activeId);
    const toItem = orderedCategories.find((item) => item.id === overId);
    if (!fromItem || !toItem || fromItem.id === toItem.id) {
      return;
    }

    try {
      setIsReordering(true);
      await API.post(
        "/admin/flashcard-reorder",
        {
          from: {
            id: fromItem.id,
            order: fromItem.order,
          },
          to: {
            id: toItem.id,
            order: toItem.order,
          },
        },
        {
          params: {
            courseId: selectedCourse,
          },
        },
      );
      await fetchCategories();
      toast.success("Category order updated successfully.");
    } catch (error) {
      console.error(error);
      toast.error(getApiErrorMessage(error, "Failed to update category order."));
    } finally {
      setIsReordering(false);
    }
  };

  // Search filter
  const filteredData = categories
    .filter((item) => item.nameCategory.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a.order - b.order);
  return (
    <>
      <div className="flex flex-col gap-5 ">
        <div className="flex justify-between flex-col lg:flex-row gap-4 items-center">
          <h2 className="justify-start text-2xl font-bold w-full lg:w-auto">
            Manage Categories
          </h2>
          <div className="flex flex-wrap flex-1 w-full gap-2 lg:gap-4 lg:justify-end">
            <CourseSelect value={selectedCourse} onChange={setSelectedCourse} />
            <TableSearch value={search} onChange={setSearch} />

            <Button
              variant="secondary"
              className="h-[44px]"
              onClick={handleAddNew}
            >
              Add New
            </Button>
          </div>
        </div>
        {!hasFetched || loading ? (
          <p className=" text-sm text-paragraph">Loading categories...</p>
        ) : filteredData.length > 0 ? (
          <ManageCategoriesTable
            data={filteredData}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onReorder={handleReorder}
            isReordering={isReordering}
          />
        ) : (
          <p className="text-sm text-paragraph">No categories found</p>
        )}
      </div>
      <ManageCategoriesDialog
        open={open}
        onOpenChange={setOpen}
        data={editData}
        selectedCourse={selectedCourse}
        onSuccess={fetchCategories}
      />
    </>
  );
};

export default ManageCategories;
