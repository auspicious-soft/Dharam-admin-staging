import FlashCardsItem from "@/components/flashCards/FlashCardsItem";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CourseSelect from "@/components/reusableComponents/CourseSelect";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import TableSearch from "@/components/reusableComponents/TableSearch";
import { useNavigate } from "react-router-dom";
import API from "@/services/api";
import { toast } from "sonner";
import { Upload } from "iconoir-react";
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

interface Category {
  _id: string;
  categoryName: string;
  courseId: string;
  price: number;
  status: string;
}

interface FlashCard {
  _id: string;
  categoryId: string;
  courseId: string;
  price: number;
  frontText: string;
  backText: string;
  frontImage?: string | null;
  backImage?: string | null;
  status: string;
  order?: number | string | null;
  createdAt: string;
  updatedAt: string;
}

const getFlashCardOrder = (card: Pick<FlashCard, "order">): number | null => {
  const order = Number(card.order);
  return Number.isFinite(order) ? order : null;
};

const sortFlashCardsByOrder = (cards: FlashCard[]): FlashCard[] => {
  return [...cards].sort((a, b) => {
    const aOrder = getFlashCardOrder(a);
    const bOrder = getFlashCardOrder(b);

    if (aOrder === null && bOrder === null) {
      return 0;
    }

    if (aOrder === null) {
      return 1;
    }

    if (bOrder === null) {
      return -1;
    }

    return aOrder - bOrder;
  });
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

type SortableFlashCardProps = {
  card: FlashCard;
  selectedCourse: string;
  categoryCourseId?: string;
  disabled?: boolean;
  onDelete: (id: string) => void;
};

const SortableFlashCard = ({
  card,
  selectedCourse,
  categoryCourseId,
  disabled = false,
  onDelete,
}: SortableFlashCardProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: card._id,
      disabled,
    });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative ${isDragging ? "opacity-80 ring-2 ring-primary_blue rounded-[20px]" : ""}`}
    >
      <Button
        type="button"
        variant="outline"
        className="absolute left-3 top-3 z-10 h-8 px-3 text-xs bg-white cursor-grab active:cursor-grabbing"
        disabled={disabled}
        {...attributes}
        {...listeners}
      >
        Drag
      </Button>
      <FlashCardsItem
        id={card._id}
        question={card.frontText}
        image={card.frontImage}
        flashcard={{
          ...card,
          courseId: categoryCourseId ?? selectedCourse,
        }}
        onDelete={onDelete}
      />
    </div>
  );
};

const FlashCards = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedCourse, setSelectedCourse] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [flashCards, setFlashCards] = useState<FlashCard[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [search, setSearch] = useState("");
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loadingFlashCards, setLoadingFlashCards] = useState(false);
  const [downloadingSample, setDownloadingSample] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [hasFetchedFlashCards, setHasFetchedFlashCards] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const hasCategories = categories.length > 0;
  const orderedFlashCards = useMemo(
    () => sortFlashCardsByOrder(flashCards),
    [flashCards],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );

  /* ------------------ Fetch Categories ------------------ */

  const fetchCategories = async (courseId: string) => {
    try {
      setLoadingCategories(true);

      const res = await API.get(`/admin/flashcard-category`, {
        params: { courseId },
      });

      const data = res.data.data || [];
      setCategories(data);

      if (data.length > 0) {
        setSelectedCategory(data[0]._id);
      } else {
        setSelectedCategory("");
      }
    } catch (error) {
      console.error("Failed to fetch categories", error);
      toast.error(getApiErrorMessage(error, "Failed to fetch categories."));
    } finally {
      setLoadingCategories(false);
    }
  };

  /* ------------------ Fetch FlashCards ------------------ */

  const fetchFlashCards = useCallback(async () => {
    try {
      setHasFetchedFlashCards(false);
      setLoadingFlashCards(true);

      const res = await API.get("/admin/flashcard", {
        params: {
          categoryId: selectedCategory,
          search: search,
        },
      });

      const data = Array.isArray(res.data.data) ? res.data.data : [];
      setFlashCards(
        sortFlashCardsByOrder(
          data.map((card: FlashCard) => ({
            ...card,
            order: Number.isFinite(Number(card.order))
              ? Number(card.order)
              : null,
          })),
        ),
      );
    } catch (error) {
      console.error("Failed to fetch flashcards", error);
      toast.error(getApiErrorMessage(error, "Failed to fetch flash cards."));
      setFlashCards([]);
    } finally {
      setLoadingFlashCards(false);
      setHasFetchedFlashCards(true);
    }
  }, [selectedCategory, search]);

  /* ------------------ Delete FlashCard ------------------ */

  const handleDelete = (id: string) => {
    setFlashCards((prev) => prev.filter((card) => card._id !== id));
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id || isReordering) {
      return;
    }

    const fromId = String(active.id);
    const toId = String(over.id);
    const fromIndex = orderedFlashCards.findIndex((card) => card._id === fromId);
    const toIndex = orderedFlashCards.findIndex((card) => card._id === toId);

    if (fromIndex < 0 || toIndex < 0) {
      return;
    }

    const fromCard = orderedFlashCards[fromIndex];
    const toCard = orderedFlashCards[toIndex];
    const fromOrder = getFlashCardOrder(fromCard) ?? fromIndex + 1;
    const toOrder = getFlashCardOrder(toCard) ?? toIndex + 1;
    const previousFlashCards = [...flashCards];

    setFlashCards((prev) => {
      const updated = sortFlashCardsByOrder(prev);
      [updated[fromIndex], updated[toIndex]] = [updated[toIndex], updated[fromIndex]];
      return updated.map((card) => {
        if (card._id === fromCard._id) {
          return { ...card, order: toOrder };
        }

        if (card._id === toCard._id) {
          return { ...card, order: fromOrder };
        }

        return card;
      });
    });

    try {
      setIsReordering(true);
      await API.patch("/admin/flashcard", {
        from: {
          id: fromCard._id,
          order: fromOrder,
        },
        to: {
          id: toCard._id,
          order: toOrder,
        },
      });
      await fetchFlashCards();
      toast.success("Flash card order updated successfully.");
    } catch (error) {
      console.error("Failed to update flash card order", error);
      setFlashCards(previousFlashCards);
      toast.error(getApiErrorMessage(error, "Failed to update flash card order."));
    } finally {
      setIsReordering(false);
    }
  };

  const handleDownloadSample = async () => {
    try {
      setDownloadingSample(true);
      const response = await API.get("/admin/flashcard-sample-CSV", {
        responseType: "blob",
      });

      const disposition =
        (response.headers?.["content-disposition"] as string | undefined) ||
        (response.headers?.["Content-Disposition"] as string | undefined) ||
        "";
      const match = disposition.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
      const filename = match?.[1] || "flashcard-sample.csv";

      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to download flashcard sample CSV", error);
      toast.error(getApiErrorMessage(error, "Failed to download sample CSV."));
    } finally {
      setDownloadingSample(false);
    }
  };

  const handleUploadClick = () => {
    if (!selectedCategory) {
      toast.error("Please select a category first.");
      return;
    }

    fileInputRef.current?.click();
  };

  const handleUploadFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0] || null;
    event.target.value = "";

    if (!file) return;

    const isCsv =
      file.type === "text/csv" || file.name.toLowerCase().endsWith(".csv");

    if (!isCsv) {
      toast.error("Only CSV files are allowed.");
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);

      await API.post(
        `/admin/flashcard-bulk?categoryId=${encodeURIComponent(selectedCategory)}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );

      toast.success("Flash cards uploaded successfully.");
      await fetchFlashCards();
    } catch (error) {
      console.error("Failed to upload flashcard CSV", error);
      toast.error(getApiErrorMessage(error, "Failed to upload CSV."));
    } finally {
      setUploading(false);
    }
  };

  /* ------------------ Effects ------------------ */

  useEffect(() => {
    if (selectedCourse) {
      setCategories([]);
      setFlashCards([]);
      setSelectedCategory("");
      setHasFetchedFlashCards(false);

      fetchCategories(selectedCourse);
    }
  }, [selectedCourse]);

  useEffect(() => {
    if (selectedCategory) {
      fetchFlashCards();
    }
  }, [selectedCategory, search, fetchFlashCards]);

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}

      <div className="flex justify-between flex-col lg:flex-row gap-4 items-center">
        <h2 className="text-2xl font-bold w-full lg:w-auto">Flash Cards</h2>

        <div className="flex flex-wrap flex-1 w-full gap-2 lg:gap-4 lg:justify-end">
          <CourseSelect value={selectedCourse} onChange={setSelectedCourse} />
          <Button
            variant="outline"
            className="h-[44px] flex border-paragraph text-paragraph items-center gap-1 md:gap-2 !text-xs"
            onClick={handleDownloadSample}
            disabled={downloadingSample}
          >
            {downloadingSample ? "Downloading..." : "Download Sample"}
          </Button>
          <Button
            variant="secondary"
            className="h-[44px] flex items-center gap-1 md:gap-2"
            onClick={handleUploadClick}
            disabled={uploading}
          >
            <Upload className="w-4 h-4" />
            {uploading ? "Uploading..." : "Upload File"}
          </Button>

          {hasCategories && (
            <Button
              variant="secondary"
              className="h-[44px]"
              onClick={() => navigate("/flash-cards/add-flash-cards")}
            >
              Add Flash Card
            </Button>
          )}
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".csv"
        onChange={handleUploadFileChange}
      />

      {/* Filters */}

      <div className="flex justify-between items-center flex-wrap gap-3 mt-3">
        {/* Category Select */}

        {hasCategories ? (
          <>
            <Select
              value={selectedCategory}
              onValueChange={(value) => setSelectedCategory(value)}
              disabled={!selectedCourse || loadingCategories}
            >
              <SelectTrigger className="max-w-72 py-[11px]">
                <SelectValue
                  placeholder={
                    loadingCategories
                      ? "Loading categories..."
                      : "Select A Flash Card Category"
                  }
                />
              </SelectTrigger>

              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat._id} value={cat._id}>
                    {cat.categoryName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex gap-1 md:gap-3 items-center">
              <TableSearch value={search} onChange={setSearch} />
              <Button
                variant="secondary"
                className="h-[44px]"
                onClick={() => navigate("/flash-cards/manage-categories")}
              >
                Manage Categories
              </Button>
            </div>
          </>
        ) : (
          <div className="w-full flex justify-end">
            <Button
              variant="secondary"
              className="h-[44px]"
              onClick={() => navigate("/flash-cards/manage-categories")}
              disabled={!selectedCourse || loadingCategories}
            >
              Add Categories
            </Button>
          </div>
        )}
      </div>

      {/* Flash Cards Grid */}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {!selectedCourse ? (
          <p className="col-span-full text-sm text-paragraph">
            Please select a course to view flash cards.
          </p>
        ) : !selectedCategory && !loadingCategories ? (
          <p className="col-span-full text-sm text-paragraph">
            No categories found. Please add categories first.
          </p>
        ) : !hasFetchedFlashCards || loadingFlashCards ? (
          <p className="col-span-full text-sm text-paragraph">
            Loading flash cards...
          </p>
        ) : orderedFlashCards.length > 0 ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={orderedFlashCards.map((card) => card._id)}
              strategy={rectSortingStrategy}
            >
              {orderedFlashCards.map((card) => {
                const category = categories.find(
                  (cat) => cat._id === card.categoryId,
                );
                return (
                  <SortableFlashCard
                    key={card._id}
                    card={card}
                    selectedCourse={selectedCourse}
                    categoryCourseId={category?.courseId}
                    disabled={isReordering}
                    onDelete={handleDelete}
                  />
                );
              })}
            </SortableContext>
          </DndContext>
        ) : (
          <p className="col-span-full text-sm text-paragraph">
            No flash cards found
          </p>
        )}
      </div>
    </div>
  );
};

export default FlashCards;
