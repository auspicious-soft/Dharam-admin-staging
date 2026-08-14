"use client";

import React, { useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { compressImageFile, fileToDataUrl } from "@/utils/imageCompression";

interface ImageUploaderProps {
  preview: string | null;
  onChange: (value: string | null) => void;
  onFileChange?: (file: File | null) => void;
  buttonLabel?: string;
  containerClass?: string;
  maxImageSizeMB?: number;
  maxImageDimension?: number;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({
  preview,
  onChange,
  onFileChange,
  buttonLabel = "Upload / Change Image",
  containerClass = "",
  maxImageSizeMB = 2,
  maxImageDimension = 1600,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      onFileChange?.(null);
      return;
    }

    try {
      const compressedImage = await compressImageFile(file, {
        maxWidthOrHeight: maxImageDimension,
      });

      const maxBytes = maxImageSizeMB * 1024 * 1024;
      if (compressedImage.size > maxBytes) {
        toast.error(`Image must be ${maxImageSizeMB}MB or smaller`);
        onFileChange?.(null);
        onChange(null);
        return;
      }

      onFileChange?.(compressedImage);

      const dataUrl = await fileToDataUrl(compressedImage);
      onChange(dataUrl);
    } catch {
      toast.error("Unable to process selected image");
      onFileChange?.(null);
    }
  };

  return (
    <div className={`flex flex-col gap-4 ${containerClass}`}>
      <div className="h-[280px] bg-[#f8f8f8] rounded-[20px] border border-[#e6e6e6] flex items-center justify-center overflow-hidden">
        {preview ? (
          <img
            src={preview}
            alt="Uploaded"
            className="w-full object-cover h-full"
          />
        ) : (
          <span className="text-gray-400 text-sm">No Image</span>
        )}
      </div>

      <Button type="button" onClick={() => fileInputRef.current?.click()}>
        {buttonLabel}
      </Button>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageChange}
        className="hidden"
      />
    </div>
  );
};

export default ImageUploader;
