export type CloudinaryAsset = {
  publicId: string;
  width: number | null;
  height: number | null;
};

export function getCloudinaryCloudName(): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName) {
    throw new Error("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME is not set");
  }
  return cloudName;
}

type ImageTransformOptions = {
  width?: number;
  height?: number;
  crop?: "limit" | "fill";
  quality?: number | "auto";
};

/**
 * Builds a delivery URL for a Cloudinary image with automatic format/quality
 * (f_auto,q_auto) so browsers get WebP/AVIF and optimally sized files.
 */
export function cloudinaryUrl(
  publicId: string,
  { width, height, crop = "limit", quality = "auto" }: ImageTransformOptions = {},
): string {
  const transformations = ["f_auto", `q_${quality}`, `c_${crop}`];
  if (width) transformations.push(`w_${width}`);
  if (height) transformations.push(`h_${height}`);

  const encodedId = publicId
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `https://res.cloudinary.com/${getCloudinaryCloudName()}/image/upload/${transformations.join(",")}/${encodedId}`;
}

export function cloudinarySrcSet(
  publicId: string,
  widths: number[],
  options: ImageTransformOptions = {},
): string {
  return widths
    .map((width) => `${cloudinaryUrl(publicId, { ...options, width })} ${width}w`)
    .join(", ");
}
