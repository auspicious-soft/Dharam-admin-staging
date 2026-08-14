export interface CompressImageOptions {
  maxWidthOrHeight?: number;
  quality?: number;
}

const DEFAULT_MAX_DIMENSION = 1600;
const DEFAULT_QUALITY = 0.82;

const SKIP_IMAGE_TYPES = new Set([
  "image/svg+xml",
  "image/gif",
  "image/bmp",
  "image/tiff",
  "image/x-icon",
]);

const LOSSY_IMAGE_TYPES = new Set(["image/jpeg", "image/webp"]);

const loadImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Unable to read image"));
    image.src = url;
  });

const toBlob = (
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Unable to compress image"));
          return;
        }
        resolve(blob);
      },
      type,
      quality,
    );
  });

export const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Unable to load image preview"));
    reader.readAsDataURL(file);
  });

export const compressImageFile = async (
  file: File,
  options?: CompressImageOptions,
): Promise<File> => {
  if (!file.type.startsWith("image/")) {
    return file;
  }

  if (SKIP_IMAGE_TYPES.has(file.type)) {
    return file;
  }

  const maxDimension = options?.maxWidthOrHeight ?? DEFAULT_MAX_DIMENSION;
  const quality = options?.quality ?? DEFAULT_QUALITY;

  const objectUrl = URL.createObjectURL(file);

  try {
    const image = await loadImage(objectUrl);
    const longestEdge = Math.max(image.width, image.height);
    const scale = longestEdge > maxDimension ? maxDimension / longestEdge : 1;

    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    if (width === image.width && height === image.height && !LOSSY_IMAGE_TYPES.has(file.type)) {
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return file;
    }

    ctx.drawImage(image, 0, 0, width, height);

    const blob = await toBlob(
      canvas,
      file.type,
      LOSSY_IMAGE_TYPES.has(file.type) ? quality : undefined,
    );

    if (blob.size >= file.size) {
      return file;
    }

    return new File([blob], file.name, {
      type: blob.type,
      lastModified: Date.now(),
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};
