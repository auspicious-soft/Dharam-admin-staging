import { useEffect, useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import EditAccessIcon from "@/assets/edit-access.png";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { SubscriptionsPurchasedType } from "./subscriptionsPurchased.type"; 
import DateInput from "@/components/reusableComponents/DateInput";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  file: SubscriptionsPurchasedType | null;
  mode: "create" | "edit";
};

const EditDialog = ({ open, onOpenChange, file, mode }: Props) => {
  const [course, setCourse] = useState("");
  const [category, setCategory] = useState("");
  const [subscriptionType, setSubscriptionType] = useState("");
  const [price, setPrice] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    if (!open) return;

    if (mode === "create") {
      // 🧹 Clear form
      setCourse("");
      setCategory("");
      setSubscriptionType("");
      setPrice("");
      setStartDate("");
      setEndDate("");
    }

    if (mode === "edit" && file) {
      // ✏️ Prefill form
      setCourse(file.courseName);
      setCategory(file.purchaseType);
      setSubscriptionType(file.planName === "-" ? "" : file.planName);
      setPrice(file.amount.replace(/[^0-9.-]+/g, ""));
      setStartDate(formatDate(file.purchaseDate));
      setEndDate(formatDate(file.endDate));
    }
  }, [open, mode, file]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader className="gap-4">
          <img
            src={EditAccessIcon}
            alt="Add Certificate"
            className="max-w-[80px] md:max-w-[100px] m-auto"
          />
          <DialogTitle className="text-center text-2xl lg:text-3xl font-bold">
            {mode === "create" ? "Add Access" : "Edit Subscriptions"}
          </DialogTitle>
          <VisuallyHidden>
            <DialogDescription></DialogDescription>
          </VisuallyHidden>
        </DialogHeader>

        <div className="space-y-4">
          {/* Course */}
          <div className="space-y-1">
            <Label>Select Course</Label>
            <Input
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              placeholder="Enter course name"
            />
          </div>

          {/* Category */}
          <div className="space-y-1">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Subscription">Subscription</SelectItem>
                <SelectItem value="Mock Exam">Mock Exam</SelectItem>
                <SelectItem value="Practice">Practice</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Subscription & Price */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Subscription Type</Label>
              <Select
                value={subscriptionType}
                onValueChange={setSubscriptionType}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Gold">Gold</SelectItem>
                  <SelectItem value="Silver">Silver</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Price</Label>
              <Input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Start Date</Label>
              <DateInput
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label>End Date</Label>
              <DateInput
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2 pt-4">
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>

            <Button className="w-full">
              {mode === "create" ? "Create Order" : "Save Changes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditDialog;

/* helper */
const formatDate = (date: string) => {
  if (!date || !date.includes("/")) {
    return "";
  }

  const [month, day, year] = date.split("/");
  if (!month || !day || !year) {
    return "";
  }

  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
};
