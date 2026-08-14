import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { FileItem } from "./uploadFiles.data";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  file: FileItem | null;
};

const FilePreviewDialog = ({ open, onOpenChange, file }: Props) => {
  if (!file) return null;

  const previewUrl = file.previewLink || file.link;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{file.name}</DialogTitle>
        </DialogHeader>
        <VisuallyHidden>
        <DialogDescription></DialogDescription>
        </VisuallyHidden>

        {file.category === "Video" && (
          <video controls className="w-full max-h-[70vh]">
            <source src={previewUrl} />
          </video>
        )}

        {file.category === "Image" && (
          <img
            src={previewUrl}
            alt={file.name}
            className="max-h-[70vh] max-w-full object-contain mx-auto"
          />
        )}

        {file.category === "File" && (
          <iframe
            src={previewUrl}
            className="w-full h-[70vh]"
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default FilePreviewDialog;
