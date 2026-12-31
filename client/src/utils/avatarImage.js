const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_SOURCE_BYTES = 5 * 1024 * 1024;
const MAX_OUTPUT_CHARS = 240_000;
const OUTPUT_SIZE = 256;

export function compressAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Choose an image file first.'));
      return;
    }
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      reject(new Error('Only PNG, JPEG, or WebP images are supported (SVG is blocked for security).'));
      return;
    }
    if (file.size > MAX_SOURCE_BYTES) {
      reject(new Error('Image must be smaller than 5 MB before compression.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = OUTPUT_SIZE;
        canvas.height = OUTPUT_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression is unavailable in this browser.'));
          return;
        }

        // Center-crop to a clean square
        const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
        const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - side) / 2));
        const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - side) / 2));
        ctx.clearRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

        let dataUrl = canvas.toDataURL('image/webp', 0.82);
        if (!dataUrl.startsWith('data:image/webp;base64,')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        if (dataUrl.length > MAX_OUTPUT_CHARS) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        }
        if (dataUrl.length > MAX_OUTPUT_CHARS) {
          reject(new Error('Compressed image is still too large. Please try a simpler image.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function getInitials(name, fallbackEmail) {
  const source = String(name || '').trim() || String(fallbackEmail || '').split('@')[0] || 'A';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}
