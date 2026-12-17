/** Small square version of a Cloudinary photo; other addresses are used as they are. */
export const squarePhoto = (url, size = 160) =>
  url?.replace(
    /(res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/)/,
    `$1c_fill,w_${size},h_${size},f_auto,q_auto/`
  )
