const UPLOAD = "/image/upload/";

/** An untouched Cloudinary upload (".../image/upload/v123/..."), which Cloudinary can resize by URL. */
export function isCloudinaryUpload(src: unknown): src is string {
  return typeof src === "string" && /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/v\d+\//.test(src);
}

/**
 * next/image loader for Cloudinary: its CDN sends the photo in the right size and format, so the first
 * visitor does not wait while our server downloads the original and converts it.
 */
export function cloudinaryLoader({ src, width }: { src: string; width: number }): string {
  return src.replace(UPLOAD, `${UPLOAD}f_auto,q_auto,c_limit,w_${width}/`);
}
