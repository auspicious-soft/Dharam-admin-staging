import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FileItem } from "./manageCategories.data";
import { Button } from "@/components/ui/button";
import CategoriesIcon from "@/assets/category-icon.png";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { useEffect, useState } from "react";
import API from "@/services/api";
import { toast } from "sonner";
import { AxiosError } from "axios";

type ManageCategoriesDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: FileItem | null;
  selectedCourse?: string;
  onSuccess?: () => void;
};

const ManageCategoriesDialog = ({
  open,
  onOpenChange,
  data,
  selectedCourse,
  onSuccess,
}: ManageCategoriesDialogProps) => {
  const isEdit = Boolean(data);

  const [categoryName, setCategoryName] = useState("");
  const [price, setPrice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (data) {
      setCategoryName(data.nameCategory);
      setPrice(data.price);
    } else {
      setCategoryName("");
      setPrice("");
    }
  }, [data, open]);

const handleSubmit = async () => {
  const trimmedCategoryName = categoryName.trim();
  const trimmedPrice = price.trim();

  if (!trimmedCategoryName) {
    toast.error("Category name is required.");
    return;
  }

  if (!isEdit && !selectedCourse) {
    toast.error("Course is required.");
    return;
  }

  if (!trimmedPrice) {
    toast.error("Price is required.");
    return;
  }

  if (Number.isNaN(Number(trimmedPrice))) {
    toast.error("Price must be a valid number.");
    return;
  }

  try {
     setIsSubmitting(true);
    if (isEdit) {
      await API.put("/admin/flashcard-category", {
        id: data?.id,     
        courseId: data?.courseId,
        categoryName: trimmedCategoryName,
        price: Number(trimmedPrice),
      });
    } else {
      await API.post("/admin/flashcard-category", {
        courseId: selectedCourse,
        categoryName: trimmedCategoryName,
        price: Number(trimmedPrice),
      });
    }

onOpenChange(false);
    onSuccess?.();
  } catch (error) {
    const err = error as AxiosError<{ message?: string }>;
    const backendMessage = err.response?.data?.message;
    toast.error(backendMessage || "Failed to save category.");
    console.error(error);
  } finally {
    setIsSubmitting(false);
  }
};

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl gap-7"
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className="gap-3">
          <img
            src={CategoriesIcon}
            alt="Categories Icon"
            className="max-w-[80px] md:max-w-[100px] m-auto"
          />

          <DialogTitle className="m-0 text-center text-black font-bold text-2xl md:text-3xl leading-[32px] md:leading-[46px]">
            {isEdit ? "Edit Category" : "Add New Category"}
          </DialogTitle>

          <VisuallyHidden>
            <DialogDescription></DialogDescription>
          </VisuallyHidden>
        </DialogHeader>

        <div className="space-y-4">
          <Input
            type="text"
            placeholder="Enter Name"
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-1">
              <Label className="text-paragraph">Price</Label>
              <Input
                type="number"
                placeholder="Enter Price"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_2fr] gap-2 pt-4">
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>

          <Button onClick={handleSubmit}>
            {isSubmitting ? "Saving..." : isEdit ? "Update" : "Save"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ManageCategoriesDialog;
