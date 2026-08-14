import React, { useState } from "react";
import { BinMinusIn, EditPencil } from "iconoir-react";
import { Button } from "../ui/button";
import { useNavigate } from "react-router-dom";
import ConfirmDialog from "../dialogs/ConfirmDialog";
import API from "@/services/api";
import { toast } from "sonner"; // or your toast library

export interface FlashCard {
  _id: string;
  categoryId: string;
  courseId: string;
  price: number;
  frontText: string;
  backText: string;
  frontImage?: string | null;
  backImage?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

type FlashCardItemProps = {
  id: string;
  question: string;
  image?: string | null;
  flashcard: FlashCard;
  onDelete?: (id: string) => void;
};

const FlashCardsItem = ({
  id,
  question,
  image,
  flashcard,
  onDelete,
}: FlashCardItemProps) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const S3_BASE_URL = import.meta.env.VITE_AWS_BUCKET_PATH;

  const handleEdit = () => {
    navigate(`/flash-cards/edit-flash-cards/${id}`, { state: { flashcard } });
  };

  const handleDelete = async () => {
    try {
      await API.delete("/admin/flashcard", {
        params: { id },
      });

      onDelete?.(id); // ← remove card from UI after successful deletion
      setOpen(false);
      toast.success("Flash card deleted successfully");
    } catch (error) {
      console.error("Failed to delete flash card", error);
      toast.error("Failed to delete flash card");
    }
  };

  return (
    <>
      <div className="p-4 relative bg-light-blue rounded-[20px] outline outline-1 outline-[#556378]/40 flex flex-col items-center gap-[10px] justify-center min-h-44">
        {image && (
          <img
            src={`${S3_BASE_URL}${image}`}
            alt="Flash card"
            className="w-[118px] h-[100px] rounded-[10px] object-cover"
          />
        )}

        <h4 className="text-center text-sm font-medium leading-7 text-Desc-464646">
          {question.replace(/<[^>]*>/g, "")}
        </h4>

        <div className="flex gap-2 absolute top-3 right-3">
          <Button size="icon" className="rounded-lg" onClick={handleEdit}>
            <EditPencil className="w-4" />
          </Button>

          <Button
            size="icon"
            variant="destructive"
            className="rounded-lg"
            onClick={() => setOpen(true)}
          >
            <BinMinusIn className="w-4" />
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={open}
        title="Delete?"
        description="Are you sure you want to delete this? This action cannot be undone."
        onCancel={() => setOpen(false)}
        onConfirm={handleDelete}
      />
    </>
  );
};

export default FlashCardsItem;
