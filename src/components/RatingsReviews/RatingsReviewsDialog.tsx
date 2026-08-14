import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RatingsReviewsType } from "./ratingsReviewsType";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Textarea } from "../ui/textarea";
import StarFilled from "@/assets/star-filled.png";
import StarEmpty from "@/assets/star-empty.png";
import { ratingsApi } from "./ratingsReviews.api";
import { toast } from "sonner";
import RatingCourseSelect from "./RatingCourseSelect";

interface RatingsReviewsDialogProps {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  editData: RatingsReviewsType | null;
  onSuccess?: () => void;
}

interface FormState {
  courseId: string;
  userName: string;
  company: string;
  title: string;
  source: string;
  feedback: string;
  stars: number;
}

const defaultForm: FormState = {
  courseId: "",
  userName: "",
  company: "",
  title: "",
  source: "",
  feedback: "",
  stars: 0,
};

const RatingsReviewsDialog: React.FC<RatingsReviewsDialogProps> = ({
  open,
  setOpen,
  editData,
  onSuccess,
}) => {
  const [form, setForm] = useState<FormState>(defaultForm);
  const [sources, setSources] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [sourcesLoading, setSourcesLoading] = useState(false);

  // Populate form when editing
  useEffect(() => {
    if (open) {
      if (editData) {
        setForm({
          courseId: editData.userId ?? "",
          userName: editData.personName ?? "",
          company: editData.companyName ?? "",
          title: editData.position ?? "",
          source: editData.source ?? "",
          feedback: editData.review ?? "",
          stars: editData.rating ?? 0,
        });
      } else {
        setForm(defaultForm);
      }
    }
  }, [open, editData]);

  // Fetch source dropdown
  useEffect(() => {
    if (!open) return;
    const fetchSources = async () => {
      setSourcesLoading(true);
      try {
        const res = await ratingsApi.getRatingDropdown();
        if (res.success) setSources(res.data);
      } catch (err) {
        console.error("Failed to fetch sources:", err);
      } finally {
        setSourcesLoading(false);
      }
    };
    fetchSources();
  }, [open]);

  const handleChange = (field: keyof FormState, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!form.courseId) return toast.error("Please select a course.");
    if (!form.userName.trim()) return toast.error("Please enter a user name.");
    if (!form.source) return toast.error("Please select a source.");
    if (!form.feedback.trim()) return toast.error("Please enter feedback.");
    if (form.stars === 0) return toast.error("Please select a star rating.");

    setLoading(true);
    try {
      if (editData) {
        await ratingsApi.updateRating(editData.id, form);
        toast.success("Review updated successfully.");
      } else {
        await ratingsApi.saveRating(form);
        toast.success("Review added successfully.");
      }
      setOpen(false);
      onSuccess?.();
    } catch (err) {
      console.error("Submit failed:", err);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl gap-6 rounded-2xl">
        <DialogHeader className="gap-2">
          <DialogTitle className="tracking-tight m-0 text-center text-black font-bold text-2xl md:text-3xl leading-[32px] md:leading-[46px]">
            {editData ? "Edit Review" : "Rate This Product"}
          </DialogTitle>
          <VisuallyHidden>
            <DialogDescription />
          </VisuallyHidden>
        </DialogHeader>

        {/* Rating Stars */}
        <div className="flex justify-center gap-[8px] star-custom">
          {[1, 2, 3, 4, 5].map((star) => (
            <img
              key={star}
              src={star <= form.stars ? StarFilled : StarEmpty}
              alt="star"
              className="w-[34px] h-[34px] cursor-pointer transition-transform hover:scale-110"
              onClick={() => handleChange("stars", star)}
            />
          ))}
        </div>

        {/* Form */}
        <div className="space-y-4 mt-3">
          <RatingCourseSelect
            value={form.courseId}
            onChange={(val) => handleChange("courseId", val)}
           
          />

          <Input
            type="text"
            placeholder="Name of User"
            value={form.userName}
            onChange={(e) => handleChange("userName", e.target.value)}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Input
              type="text"
              placeholder="Company"
              value={form.company}
              onChange={(e) => handleChange("company", e.target.value)}
            />
            <Input
              type="text"
              placeholder="Title"
              value={form.title}
              onChange={(e) => handleChange("title", e.target.value)}
            />
          </div>

          <Select
            value={form.source}
            onValueChange={(val) => handleChange("source", val)}
            disabled={sourcesLoading}
          >
            <SelectTrigger>
              <SelectValue placeholder={sourcesLoading ? "Loading..." : "Select Source"} />
            </SelectTrigger>
            <SelectContent>
              {sources.map((src) => (
                <SelectItem key={src} value={src}>
                  {src}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Textarea
            placeholder="Write your feedback"
            className="min-h-[112px]"
            value={form.feedback}
            onChange={(e) => handleChange("feedback", e.target.value)}
          />
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3 pt-4">
          <DialogClose asChild>
            <Button variant="outline" className="rounded-full h-12" disabled={loading}>
              Cancel
            </Button>
          </DialogClose>

          <Button className="rounded-full h-12" onClick={handleSubmit} disabled={loading}>
            {loading ? "Submitting..." : "Submit"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RatingsReviewsDialog;