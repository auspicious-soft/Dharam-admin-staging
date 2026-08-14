import CourseSelect from "@/components/reusableComponents/CourseSelect";
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import SuccessfullyIcon from "@/assets/successfully-icon.png";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import RichTextEditor from "@/components/reusableComponents/RichTextEditor";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import QuestionSuccessDialog from "@/components/dialogs/QuestionSuccessDialog";
import FileUploadInput from "@/components/reusableComponents/FileUploadInput";
import API from "@/services/api";
import { toast } from "sonner";

interface Category {
  _id: string;
  categoryName: string;
}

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

const AddFlashCard = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const isEdit = Boolean(id);

  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");

  const [price, setPrice] = useState<string>("");
  const [frontValue, setFrontValue] = useState("");
  const [backValue, setBackValue] = useState("");

  const [frontImage, setFrontImage] = useState<File | null>(null);
  const [backImage, setBackImage] = useState<File | null>(null);
  const [frontImageUrl, setFrontImageUrl] = useState<string>("");
  const [backImageUrl, setBackImageUrl] = useState<string>("");

  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loadingFlashCard, setLoadingFlashCard] = useState(false);
  const [saving, setSaving] = useState(false);

  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const hasRichTextContent = (value: string) =>
    value
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .trim().length > 0;

  const isImageFile = (file: File) => {
    if (file.type.startsWith("image/")) {
      return true;
    }

    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    return [
      "jpg",
      "jpeg",
      "png",
      "gif",
      "webp",
      "svg",
      "bmp",
      "tif",
      "tiff",
      "ico",
      "heic",
      "heif",
      "avif",
    ].includes(extension);
  };

  /* ---------------- Fetch Categories ---------------- */

  const fetchCategories = async (courseId: string) => {
    if (!courseId) return;
    try {
      setLoadingCategories(true);
      const res = await API.get("/admin/flashcard-category", {
        params: { courseId },
      });
      setCategories(res.data.data || []);
    } catch (error) {
      console.error("Failed to fetch categories", error);
      toast.error(getApiErrorMessage(error, "Failed to fetch categories."));
    } finally {
      setLoadingCategories(false);
    }
  };

  /* ---------------- Fetch FlashCard Fallback ---------------- */

  const fetchFlashCard = useCallback(async () => {
    try {
      setLoadingFlashCard(true);
      const res = await API.get("/admin/flashcard", {
        params: { categoryId: "", search: "" },
      });
      console.log('res:', res);
      const list = Array.isArray(res.data.data) ? res.data.data : [];
      const data = list.find((item: { _id: string }) => item._id === id);

      if (!data) {
        console.error("Flashcard not found in list");
        return;
      }

      setSelectedCourse(data.courseId ?? "");
      setSelectedCategory(data.categoryId ?? "");
      setPrice(String(data.price ?? ""));
      setFrontValue(data.frontText || "");
      setBackValue(data.backText || "");
      setFrontImageUrl(data.frontImage || "");
      setBackImageUrl(data.backImage || "");

      fetchCategories(data.courseId);
    } catch (error) {
      console.error("Failed to fetch flashcard", error);
      toast.error(getApiErrorMessage(error, "Failed to fetch flash card."));
    } finally {
      setLoadingFlashCard(false);
    }
  }, [id]);

  /* ---------------- Save FlashCard ---------------- */

  const handleSaveChanges = async () => {
    if (!selectedCourse) {
      toast.error("Please select a course.");
      return;
    }

    if (!selectedCategory) {
      toast.error("Please select a category.");
      return;
    }

    if (!hasRichTextContent(frontValue)) {
      toast.error("Front content is required.");
      return;
    }

    if (!hasRichTextContent(backValue)) {
      toast.error("Back content is required.");
      return;
    }

    if (frontImage && !isImageFile(frontImage)) {
      toast.error("Front image must be a valid image file.");
      return;
    }

    if (backImage && !isImageFile(backImage)) {
      toast.error("Back image must be a valid image file.");
      return;
    }

    try {
      setSaving(true);

      const formData = new FormData();

      if (isEdit && id) {
        formData.append("id", id);
      }

      formData.append("categoryId", selectedCategory);
      formData.append("price", String(parseFloat(price) || 0));
      formData.append("frontText", frontValue);
      formData.append("backText", backValue);
      formData.append("status", "ACTIVE");

      if (frontImage) {
        formData.append("frontImage", frontImage);
      } else if (frontImageUrl) {
        formData.append("frontImage", frontImageUrl);
      }

      if (backImage) {
        formData.append("backImage", backImage);
      } else if (backImageUrl) {
        formData.append("backImage", backImageUrl);
      }

      if (isEdit) {
        await API.put(`/admin/flashcard`, formData);
      } else {
        await API.post(`/admin/flashcard`, formData);
      }

      setIsDialogOpen(true);
    } catch (error) {
      console.error("Failed to save flashcard", error);
      toast.error(getApiErrorMessage(error, "Failed to save flashcard."));
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- Effects ---------------- */

  useEffect(() => {
    if (selectedCourse && !isEdit) {
      fetchCategories(selectedCourse);
    }
  }, [selectedCourse, isEdit]);

  useEffect(() => {
    const passed = location.state?.flashcard;

    if (isEdit && id) {
      if (passed) {
        setSelectedCourse(passed.courseId ?? "");
        setSelectedCategory(passed.categoryId ?? "");
        setPrice(String(passed.price ?? ""));
        setFrontValue(passed.frontText || "");
        setBackValue(passed.backText || "");
        setFrontImageUrl(passed.frontImage || "");
        setBackImageUrl(passed.backImage || "");
        fetchCategories(passed.courseId);
      } else {
        fetchFlashCard();
      }
    }
  }, [fetchFlashCard, id, isEdit, location.state]);

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    navigate("/flash-cards")
  };

  if (loadingFlashCard) {
    return (
      <div className="flex justify-center items-center h-[300px]">
        <p className="text-sm text-gray-500">Loading flash card...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between flex-wrap gap-4 items-center">
        <h2 className="text-2xl font-bold">
          {isEdit ? "Edit Flash Card" : "Add Flash Card"}
        </h2>

        <CourseSelect
          value={selectedCourse}
          onChange={setSelectedCourse}
          disabled={isEdit}
          autoSelect={!isEdit}
        />
      </div>

      <div className="bg-light-blue rounded-2xl p-4 space-y-4">
        <div className="grid grid-cols-1 gap-4">
          <Select
            value={selectedCategory}
            onValueChange={setSelectedCategory}
            disabled={loadingCategories}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select A Flash Card Category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat._id} value={cat._id}>
                  {cat.categoryName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* <Input
            className="flex-1"
            type="number"
            min="0"
            step="0.01"
            placeholder="Enter Price"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          /> */}
        </div>

        {/* ---------- Front ---------- */}
        <div className="space-y-1">
          <Label className="text-paragraph">Front</Label>
          <div className="rounded-2xl p-4 space-y-4 pt-0 border border-[#dddddd]">
            <RichTextEditor value={frontValue} onChange={setFrontValue} />
            <div className="space-y-2">
              <Label className="text-paragraph">Upload Image</Label>
              {frontImageUrl && !frontImage && (
                <Input
                  type="text"
                  placeholder="Image URL"
                  value={frontImageUrl}
                  onChange={(e) => setFrontImageUrl(e.target.value)}
                />
              )}
              <FileUploadInput
                placeholder="Select"
                accept="image/*"
                maxImageSizeMB={2}
                onFileChange={(file) => {
                  if (file && !isImageFile(file)) {
                    toast.error("Please select an image file only.");
                    return;
                  }
                  setFrontImage(file);
                  if (file) setFrontImageUrl("");
                }}
              />
            </div>
          </div>
        </div>

        {/* ---------- Back ---------- */}
        <div className="space-y-1">
          <Label className="text-paragraph">Back</Label>
          <div className="rounded-2xl p-4 pt-0 space-y-4 border border-[#dddddd]">
            <RichTextEditor value={backValue} onChange={setBackValue} />
            <div className="space-y-2">
              <Label className="text-paragraph">Upload Image</Label>
              {backImageUrl && !backImage && (
                <Input
                  type="text"
                  placeholder="Image URL"
                  value={backImageUrl}
                  onChange={(e) => setBackImageUrl(e.target.value)}
                />
              )}
              <FileUploadInput
                placeholder="Select"
                accept="image/*"
                maxImageSizeMB={2}
                onFileChange={(file) => {
                  if (file && !isImageFile(file)) {
                    toast.error("Please select an image file only.");
                    return;
                  }
                  setBackImage(file);
                  if (file) setBackImageUrl("");
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 pt-2 max-w-xl ml-auto w-full">
        <Button variant="outline" onClick={() => navigate("/flash-cards")}>
          Cancel
        </Button>
        <Button onClick={handleSaveChanges} disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      <QuestionSuccessDialog
        open={isDialogOpen}
        onClose={handleDialogClose}
        icon={SuccessfullyIcon}
        title="Saved Successfully"
      />
    </div>
  );
};

export default AddFlashCard;
