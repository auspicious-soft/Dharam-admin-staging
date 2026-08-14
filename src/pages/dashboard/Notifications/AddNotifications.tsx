// src/pages/AddNotifications.tsx

import RatingCourseSelect from "@/components/RatingsReviews/RatingCourseSelect";
import DateInput from "@/components/reusableComponents/DateInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import React, { useEffect, useMemo, useState } from "react";
import { addNotification } from "@/components/notifications/notifications.api";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

// Proper Type
type FormType = {
  title: string;
  courseId: string;
  description: string;
  date: string;
  time: string;
};

const AddNotifications = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const formatLocalDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const getScheduledDateTime = (date: string, time: string): Date | null => {
    if (!date || !time) {
      return null;
    }

    const [hourString] = time.split(":");
    const hour = Number(hourString);
    if (!Number.isFinite(hour) || hour < 0 || hour > 24) {
      return null;
    }

    const baseDate = new Date(`${date}T00:00:00`);
    if (Number.isNaN(baseDate.getTime())) {
      return null;
    }

    if (hour === 24) {
      baseDate.setDate(baseDate.getDate() + 1);
      baseDate.setHours(0, 0, 0, 0);
      return baseDate;
    }

    baseDate.setHours(hour, 0, 0, 0);
    return baseDate;
  };

  const now = new Date();
  const todayDate = formatLocalDate(now);
  const nextHour = Math.min(24, now.getHours() + 1);
  const hourOptions = Array.from({ length: 25 }, (_, hour) =>
    `${String(hour).padStart(2, "0")}:00`
  );

  const [form, setForm] = useState<FormType>({
    title: "",
    courseId: "",
    description: "",
    date: "",
    time: "",
  });

  const availableHourOptions = useMemo(() => {
    if (!form.date) {
      return hourOptions;
    }

    if (form.date !== todayDate) {
      return hourOptions;
    }

    return hourOptions.filter((hour) => Number(hour.slice(0, 2)) >= nextHour);
  }, [form.date, hourOptions, nextHour, todayDate]);

  // Handle Change
  const handleChange = (key: keyof FormType, value: string) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  useEffect(() => {
    if (form.time && !availableHourOptions.includes(form.time)) {
      setForm((prev) => ({ ...prev, time: "" }));
    }
  }, [availableHourOptions, form.time]);

  // Submit
  const handleSubmit = async () => {
    try {
      // Validation
      if (
        !form.title ||
        !form.courseId ||
        !form.description ||
        !form.date ||
        !form.time
      ) {
        toast.error("Please fill all fields");
        return;
      }

      const scheduledDateTime = getScheduledDateTime(form.date, form.time);
      if (!scheduledDateTime || scheduledDateTime.getTime() <= Date.now()) {
        toast.error("Please select a future date and time.");
        return;
      }

      setLoading(true);

      const payload = {
        title: form.title,
        courseId: form.courseId,
        description: form.description,
        type: "NOTIFICATION",
        date: form.date,
        time: form.time,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      };

      console.log("Payload:", payload);

      await addNotification(payload);

      toast.success("Notification added successfully!");

      navigate("/notifications");
    } catch (error) {
      console.error("Error adding notification:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex justify-between flex-col lg:flex-row gap-4 items-center">
        <h2 className="text-2xl font-bold w-full lg:w-auto">
          Notifications
        </h2>
      </div>

      {/* Form */}
      <div className="p-4 bg-light-blue rounded-[20px] flex flex-col gap-4">

        {/* Title */}
        <Input
          type="text"
          placeholder="Title of section"
          value={form.title}
          onChange={(e) => handleChange("title", e.target.value)}
        />

        {/* Course */}
        <RatingCourseSelect
          value={form.courseId}
          onChange={(val: string) => handleChange("courseId", val)}
        />

        {/* Description */}
        <Textarea
          placeholder="Description"
          rows={3}
          value={form.description}
          onChange={(e) => handleChange("description", e.target.value)}
        />

        {/* Date & Time */}
        <div className="flex flex-col lg:flex-row gap-4 w-full">

          {/* Date */}
          <div className="space-y-1 w-full">
            <Label>Select Date</Label>
            <DateInput
              value={form.date}
              onChange={(e) => handleChange("date", e.target.value)}
              min={todayDate}
            />
          </div>

          {/* Time */}
          <div className="space-y-1 w-full">
            <Label>Select Time</Label>
            <Select
              value={form.time}
              onValueChange={(val: string) => handleChange("time", val)}
              disabled={!form.date}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select hours" />
              </SelectTrigger>
              <SelectContent>
                {availableHourOptions.length > 0 ? (
                  availableHourOptions.map((hour) => (
                    <SelectItem key={hour} value={hour}>
                      {hour}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="no-available-hours" disabled>
                    No available time today
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Submit */}
        <Button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Sending...
            </>
          ) : (
            "Send"
          )}
        </Button>
      </div>
    </div>
  );
};

export default AddNotifications;
