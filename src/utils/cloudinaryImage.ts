const cloudinaryUploadUrl = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)/i

export function getOptimizedCloudinaryImageUrl(url: string | undefined, width: number): string | undefined {
  if (!url) return url

  const uploadPath = url.match(cloudinaryUploadUrl)?.[0]
  if (!uploadPath) return url

  const transformation = `f_auto,q_auto,w_${width},c_limit`
  const resourcePath = url.slice(uploadPath.length)
  if (resourcePath.startsWith(`${transformation}/`)) return url

  return `${uploadPath}${transformation}/${resourcePath}`
}
