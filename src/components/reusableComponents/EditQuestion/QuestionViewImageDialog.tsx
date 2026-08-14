"use client";
import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
} from "@/components/ui/dialog";

type QuestionViewImageDialogProps = {
  imageUrl?: string | null;
};

const QuestionViewImageDialog = ({ imageUrl }: QuestionViewImageDialogProps) => {
  const s3BaseUrl = import.meta.env.VITE_AWS_BUCKET_PATH as string | undefined;

  const resolvedImageUrl = React.useMemo(() => {
    const value = imageUrl?.trim();
    if (!value) return "";

    if (/^https?:\/\//i.test(value)) {
      return value;
    }

    const base = (s3BaseUrl ?? "").trim();
    if (!base) return value;

    const normalizedBase = base.endsWith("/") ? base : `${base}/`;
    const normalizedValue = value.startsWith("/") ? value.slice(1) : value;
    return `${normalizedBase}${normalizedValue}`;
  }, [imageUrl, s3BaseUrl]);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          className="bg-paragraph hover:bg-black rounded text-white !text-xs font-medium !px-[18px] !py-[9px]"
          disabled={!resolvedImageUrl}
        >
          View Image
        </Button>
      </DialogTrigger>

      {/* Dialog */}
      <DialogContent className="max-w-2xl gap-7">
        <DialogHeader />

        {/* Dialog Body */}
        <div className="space-y-4">
          {resolvedImageUrl ? (
            <img src={resolvedImageUrl} alt="Question" className="w-full rounded-md" />
          ) : (
            <p className="text-sm text-muted-foreground">No image available for this question.</p>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="w-full">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default QuestionViewImageDialog;
