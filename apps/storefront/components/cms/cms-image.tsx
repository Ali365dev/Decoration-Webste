"use client";

import Image, { type ImageProps } from "next/image";
import { cloudinaryLoader, isCloudinaryUpload } from "@/lib/cloudinary";

/** next/image for photos set in the dashboard: Cloudinary uploads are sized by Cloudinary itself. */
export function CmsImage({ alt, ...props }: ImageProps) {
  return <Image {...props} alt={alt} loader={isCloudinaryUpload(props.src) ? cloudinaryLoader : undefined} />;
}
