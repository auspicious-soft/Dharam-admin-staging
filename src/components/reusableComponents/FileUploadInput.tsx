import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Attachment } from "iconoir-react";
import { toast } from "sonner";
import { compressImageFile } from "@/utils/imageCompression";

type FileUploadInputProps = {
  placeholder?: string;
  value?: string;
  accept?: string;
  multiple?: boolean;
  maxImageSizeMB?: number;
  optimizeImages?: boolean;
  maxImageDimension?: number;
  onValidationError?: (message: string) => void;
  onFileChange?: (file: File | null) => void;
  onFilesChange?: (files: File[]) => void;
};

export default function FileUploadInput({
  placeholder = "Select",
  value,
  accept,
  multiple = false,
  maxImageSizeMB,
  optimizeImages = true,
  maxImageDimension,
  onValidationError,
  onFileChange,
  onFilesChange,
}: FileUploadInputProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState("");

  useEffect(() => {
    setSelectedFileName("");
  }, [value]);

  const handleClick = () => {
    fileRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];

    if (files.length === 0) {
      setSelectedFileName("");
      onFilesChange?.([]);
      onFileChange?.(null);
      return;
    }

    const maxBytes = maxImageSizeMB ? maxImageSizeMB * 1024 * 1024 : null;
    const processedFiles: File[] = [];

    for (const selectedFile of files) {
      let nextFile = selectedFile;

      if (optimizeImages && selectedFile.type.startsWith("image/")) {
        try {
          nextFile = await compressImageFile(selectedFile, {
            maxWidthOrHeight: maxImageDimension,
          });
        } catch {
          nextFile = selectedFile;
        }
      }

      if (
        maxBytes !== null &&
        nextFile.type.startsWith("image/") &&
        nextFile.size > maxBytes
      ) {
        const message = `Image must be ${maxImageSizeMB}MB or smaller. Please choose a smaller image.`;
        if (onValidationError) {
          onValidationError(message);
        } else {
          toast.error(message);
        }
        continue;
      }

      processedFiles.push(nextFile);
    }

    if (processedFiles.length === 0) {
      setSelectedFileName("");
      onFilesChange?.([]);
      onFileChange?.(null);
      return;
    }

    setSelectedFileName(processedFiles.map((f) => f.name).join(", "));

    onFilesChange?.(processedFiles);
    onFileChange?.(processedFiles[0] ?? null);
  };

  return (
    <>
      <input
        ref={fileRef}
        type="file"
        className="hidden"
        accept={accept}
        multiple={multiple}
        onChange={handleFileChange}
      />

      <div className="relative w-full" onClick={handleClick}>
        <Input
          readOnly
          value={selectedFileName || value || ""}
          placeholder={placeholder}
          className="pr-10"
        />
        <Attachment className="absolute w-4 right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>
    </>
  );
}
