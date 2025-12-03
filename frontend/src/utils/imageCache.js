// frontend/src/utils/imageCache.js
const imageCache = new Map();

export async function getProductImage(productId, backendUrl, placeholder) {
  if (imageCache.has(productId)) {
    return imageCache.get(productId);
  }
  try {
    const res = await fetch(`${backendUrl}/api/products/${productId}/image`);
    if (res.ok) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      imageCache.set(productId, url);
      return url;
    }
  } catch {}
  imageCache.set(productId, placeholder);
  return placeholder;
}

export function clearImageCache() {
  for (const url of imageCache.values()) {
    if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
  }
  imageCache.clear();
} 