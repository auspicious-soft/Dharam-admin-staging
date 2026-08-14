"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import AddCertificateIcon from "@/assets/add-certificate.png";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import DateInput from "@/components/reusableComponents/DateInput";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import API from "@/services/api";
import { toast } from "sonner";
import { useParams } from "react-router-dom";

type TemplateOption = {
  id: string;
  name: string;
  templateType: string | null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const pickString = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
};

const extractTemplateOptions = (responseData: unknown): TemplateOption[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  const topData = responseData.data;
  const list = Array.isArray(topData)
    ? topData
    : isRecord(topData) && Array.isArray(topData.data)
      ? topData.data
      : isRecord(topData) && Array.isArray(topData.templates)
        ? topData.templates
        : [];

  return list
    .map((item: unknown, index) => {
      console.log("item: ", item);
      if (!isRecord(item)) {
        return null;
      }

      const id =
        pickString(item._id, item.id, item.templateId) ?? `template-${index}`;
      const name = pickString(item.templateName, item.name, item.title);
      const templateType = pickString(
        (
          item as { defaults?: { templateType?: string } }
        )?.defaults?.templateType
          ?.toLowerCase()
          .replace(/^./, (char) => char.toUpperCase()),
        item.type,
      );
      if (!name) {
        return null;
      }

      return { id, name, templateType };
    })
    .filter((item): item is TemplateOption => item !== null);
};

const AddCertificate = () => {
  const { id: userId } = useParams<{ id: string }>();
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [sendEmail, setSendEmail] = React.useState("yes");
  const [startDate, setStartDate] = React.useState("");
  const [selectedTemplateId, setSelectedTemplateId] = React.useState("");
  const [templates, setTemplates] = React.useState<TemplateOption[]>([]);
  console.log("templates: ", templates);
  const [isTemplatesLoading, setIsTemplatesLoading] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fetchCertificateTemplates = React.useCallback(async () => {
    try {
      setIsTemplatesLoading(true);
      const response = await API.get("/admin/certificate-template");
      setTemplates(extractTemplateOptions(response.data as unknown));
    } catch (error) {
      setTemplates([]);
      toast.error("Failed to load certificate templates.");
      console.error("Failed to fetch /admin/certificate-template:", error);
    } finally {
      setIsTemplatesLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!open) {
      return;
    }

    fetchCertificateTemplates();
  }, [open, fetchCertificateTemplates]);

  const resetForm = () => {
    setName("");
    setEmail("");
    setSendEmail("yes");
    setStartDate("");
    setSelectedTemplateId("");
  };

  const handleUpload = async () => {
    if (!userId) {
      toast.error("User id is missing.");
      return;
    }

    if (!name.trim() || !email.trim() || !selectedTemplateId || !startDate) {
      toast.error("Please fill all required fields.");
      return;
    }

    const completionDate = `${startDate}T00:00:00.000Z`;

    try {
      setIsSubmitting(true);
      await API.post("/admin/generate-certificate-modal", {
        userId,
        userEmail: email.trim(),
        templateId: selectedTemplateId,
        sendEmail,
        completionDate,
        userName: name.trim(),
      });
      toast.success("Certificate generated successfully.");
      setOpen(false);
      resetForm();
    } catch (error: any) {
      toast.error(
        error.response.data.message || "Failed to generate certificate.",
      );
      console.error("Failed to post /admin/generate-certificate-modal:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          resetForm();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="secondary"
          className="h-[44px] flex items-center gap-1 md:gap-2"
        >
          Add A Certificate
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-2xl gap-7">
        <DialogHeader className="gap-3">
          <img
            src={AddCertificateIcon}
            alt="Add Certificate"
            className="max-w-[80px] md:max-w-[100px] m-auto"
          />
          <DialogTitle className="m-0 text-center text-black font-bold text-2xl md:text-3xl leading-[32px] md:leading-[46px]">
            Add Certificate
          </DialogTitle>
          <VisuallyHidden>
            <DialogDescription></DialogDescription>
          </VisuallyHidden>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-paragraph">Name*</Label>
            <Input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Peacock"
            />
          </div>

          <div className="space-y-1">
            <Label>Email*</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-paragraph">Send Email</Label>
              <Select value={sendEmail} onValueChange={setSendEmail}>
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-paragraph">Certificate Template*</Label>
              <Select
                value={selectedTemplateId}
                onValueChange={setSelectedTemplateId}
                disabled={isTemplatesLoading || templates.length === 0}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      isTemplatesLoading
                        ? "Loading templates..."
                        : "Select Template"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((template: any) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.name}{" "}
                      {template.templateType
                        ? `(${template.templateType})`
                        : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-paragraph">Date of Completion*</Label>
            <DateInput
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_2fr] gap-2 pt-4">
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              type="button"
              className="w-full"
              onClick={handleUpload}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Uploading..." : "Upload"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddCertificate;
