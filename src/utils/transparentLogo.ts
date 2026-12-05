export const RAW_ISHETHRA_LOGO_SRC = '/assets/aistudio/ISHETHRA_d78b954f.png';

let cachedPromise: Promise<string> | null = null;
let cachedDataUrl: string | null = null;

function isNearWhite(r: number, g: number, b: number): boolean {
  return r > 235 && g > 235 && b > 235;
}

/**
 * Loads the Ishethra logo onto an offscreen HTML5 canvas and converts the outer
 * near-white background (R > 235 && G > 235 && B > 235) to transparent (alpha = 0)
 * using border flood-fill so inner white lettering inside the emblem stays crisp.
 */
export function getTransparentLogoDataUrl(): Promise<string> {
  if (cachedDataUrl) {
    return Promise.resolve(cachedDataUrl);
  }
  if (cachedPromise) {
    return cachedPromise;
  }

  cachedPromise = new Promise<string>((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve(RAW_ISHETHRA_LOGO_SRC);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(RAW_ISHETHRA_LOGO_SRC);
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(RAW_ISHETHRA_LOGO_SRC);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const enqueueIfWhite = (x: number, y: number) => {
          const idx = y * w + x;
          if (visited[idx]) return;
          const off = idx * 4;
          if (data[off + 3] === 0 || isNearWhite(data[off], data[off + 1], data[off + 2])) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        // Seed flood-fill from all 4 edges of the image
        for (let x = 0; x < w; x++) {
          enqueueIfWhite(x, 0);
          enqueueIfWhite(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          enqueueIfWhite(0, y);
          enqueueIfWhite(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const off = idx * 4;
          data[off + 3] = 0;

          const x = idx % w;
          const y = (idx - x) / w;

          if (x > 0) enqueueIfWhite(x - 1, y);
          if (x < w - 1) enqueueIfWhite(x + 1, y);
          if (y > 0) enqueueIfWhite(x, y - 1);
          if (y < h - 1) enqueueIfWhite(x, y + 1);
        }

        // Soft 1px fringe cleanup on anti-aliased light border pixels adjacent to removed background
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            const off = idx * 4;
            const r = data[off];
            const g = data[off + 1];
            const b = data[off + 2];
            if (r > 218 && g > 218 && b > 218) {
              const touchesBg =
                visited[idx - 1] ||
                visited[idx + 1] ||
                visited[idx - w] ||
                visited[idx + w];
              if (touchesBg) {
                data[off + 3] = 0;
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const resultUrl = canvas.toDataURL('image/png');
        cachedDataUrl = resultUrl;
        resolve(resultUrl);
      } catch {
        resolve(RAW_ISHETHRA_LOGO_SRC);
      }
    };

    img.onerror = () => {
      resolve(RAW_ISHETHRA_LOGO_SRC);
    };

    img.src = RAW_ISHETHRA_LOGO_SRC;
  });

  return cachedPromise;
}

export function getCachedTransparentLogo(): string {
  return cachedDataUrl ?? RAW_ISHETHRA_LOGO_SRC;
}
