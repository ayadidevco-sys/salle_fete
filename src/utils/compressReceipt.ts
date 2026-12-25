export interface CompressReceiptResult {
  file: File;
  originalBytes: number;
  finalBytes: number;
  compressed: boolean;
}

const MAX_DIMENSION_PX = 1600;
const INITIAL_QUALITY = 0.78;
const SECONDARY_QUALITY = 0.6;
const SECONDARY_THRESHOLD_BYTES = 800 * 1024;

function replaceExtension(filename: string, ext: string): string {
  const base = filename.replace(/\.[^/.]+$/, '') || 'receipt';
  return `${base}.${ext}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

async function loadImageSource(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close(),
    };
  }

  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to decode image'));
    el.src = url;
  });

  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    cleanup: () => URL.revokeObjectURL(url),
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Compresses image receipts (JPEG/PNG/WEBP) client-side before upload using Canvas.
 * PDFs are returned untouched because browsers cannot re-compress PDF streams natively.
 */
export async function compressReceiptFile(file: File): Promise<CompressReceiptResult> {
  const originalBytes = file.size;

  if (!file.type.startsWith('image/')) {
    return { file, originalBytes, finalBytes: originalBytes, compressed: false };
  }

  const source = await loadImageSource(file);
  try {
    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(source.width, source.height));
    const targetW = Math.max(1, Math.round(source.width * scale));
    const targetH = Math.max(1, Math.round(source.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { file, originalBytes, finalBytes: originalBytes, compressed: false };
    }

    // Paint a solid white background so transparent PNG invoices remain legible
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    source.draw(ctx, targetW, targetH);

    let targetMime = 'image/webp';
    let ext = 'webp';
    let blob = await canvasToBlob(canvas, targetMime, INITIAL_QUALITY);

    // Fallback to JPEG if browser lacks WebP encoding support
    if (!blob || blob.type !== 'image/webp') {
      targetMime = 'image/jpeg';
      ext = 'jpg';
      blob = await canvasToBlob(canvas, targetMime, INITIAL_QUALITY);
    }

    // Run a second pass at lower quality if image is still large
    if (blob && blob.size > SECONDARY_THRESHOLD_BYTES) {
      const smallerBlob = await canvasToBlob(canvas, targetMime, SECONDARY_QUALITY);
      if (smallerBlob && smallerBlob.size < blob.size) {
        blob = smallerBlob;
      }
    }

    if (!blob || blob.size >= originalBytes) {
      return { file, originalBytes, finalBytes: originalBytes, compressed: false };
    }

    const compressedFile = new File([blob], replaceExtension(file.name, ext), {
      type: targetMime,
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      originalBytes,
      finalBytes: compressedFile.size,
      compressed: true,
    };
  } finally {
    source.cleanup();
  }
}
