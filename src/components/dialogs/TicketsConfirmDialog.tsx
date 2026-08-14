import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import SuccessfullyIcon from "@/assets/successfully-icon.png";
import { Textarea } from "@/components/ui/textarea";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
  isProcessing?: boolean;
  processingText?: string;
  commentValue?: string;
  onCommentChange?: (value: string) => void;
  commentPlaceholder?: string;
}

const TicketsConfirmDialog = ({
  open,
  title = "Are you sure?",
  description = "Are you sure you want to delete this? This action cannot be undone.",
  onConfirm,
  onCancel,
  isProcessing = false,
  processingText = "Processing...",
  commentValue,
  onCommentChange,
  commentPlaceholder = "Enter resolved comments",
}: ConfirmDialogProps) => {
  const [localProcessing, setLocalProcessing] = useState(false);
  const effectiveProcessing = isProcessing || localProcessing;

  const handleConfirm = async () => {
    try {
      if (effectiveProcessing) {
        return;
      }
      setLocalProcessing(true);
      await onConfirm();
    } catch (error) {
      console.error(error);
    } finally {
      setLocalProcessing(false);
    }
  };

  useEffect(() => {
    if (!open) {
      setLocalProcessing(false);
    }
  }, [open]);

  return (
    <AlertDialog
      open={open}
      onOpenChange={() => {
        if (effectiveProcessing) {
          return;
        }
        onCancel();
      }}
    >
      <AlertDialogContent
        className="text-center gap-0"
        onEscapeKeyDown={(event) => {
          if (effectiveProcessing) {
            event.preventDefault();
          }
        }}
      >
        <img
          src={SuccessfullyIcon}
          alt="Success Icon"
          className="max-w-[80px] md:max-w-[100px] m-auto"
        />

        <AlertDialogHeader>
          {!effectiveProcessing ? (
            <>
              <AlertDialogTitle className="text-3xl font-bold text-center leading-[65px]">
                {title}
              </AlertDialogTitle>

              <AlertDialogDescription className="text-base text-center text-paragraph leading-6">
                {description}
              </AlertDialogDescription>
              {onCommentChange && (
                <Textarea
                  value={commentValue ?? ""}
                  onChange={(event) => onCommentChange(event.target.value)}
                  placeholder={commentPlaceholder}
                  className="mt-5 min-h-28 text-left"
                />
              )}
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 py-6">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                {processingText}
              </div>
            </div>
          )}
        </AlertDialogHeader>

        {!effectiveProcessing && (
          <AlertDialogFooter className="mt-7">
            <AlertDialogCancel
              className="flex-1 border-primary_blue !text-primary_blue"
              onClick={onCancel}
              disabled={effectiveProcessing}
            >
              No
            </AlertDialogCancel>

            <Button
              className="px-11"
              type="button"
              onClick={handleConfirm}
              disabled={effectiveProcessing}
            >
              Yes
            </Button>
          </AlertDialogFooter>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default TicketsConfirmDialog;
