// Shared SVG/PNG helpers used by the grid modal and the per-icon page.
export function extractEmbeddedImageBlob(svg: string): Blob | null {
  const m = svg.match(/data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)/i);
  if (!m) return null;
  const mime = m[1].toLowerCase() === 'jpg' ? 'image/jpeg' : `image/${m[1].toLowerCase()}`;
  const b64 = m[2].replace(/\s/g, '');
  try {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime === 'image/webp' ? 'image/png' : mime });
  } catch {
    return null;
  }
}

export function prepareSvgForRaster(svg: string, size: number): string {
  let out = svg.trim();
  if (!out.includes('xmlns=')) {
    out = out.replace(/<svg\b/, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (/\swidth=/.test(out) || /\sheight=/.test(out)) {
    out = out.replace(/\swidth="[^"]*"/, ` width="${size}"`).replace(/\sheight="[^"]*"/, ` height="${size}"`);
    if (!/\swidth=/.test(out)) out = out.replace(/<svg\b/, `<svg width="${size}"`);
    if (!/\sheight=/.test(out)) out = out.replace(/<svg\b/, `<svg height="${size}"`);
  } else {
    out = out.replace(/<svg\b/, `<svg width="${size}" height="${size}"`);
  }
  return out;
}

export async function svgToPngBlob(
  svg: string,
  size: number,
  background: 'transparent' | 'white' | 'dark' = 'transparent'
): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if (background === 'white') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
  } else if (background === 'dark') {
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, size, size);
  }

  const embedded = extractEmbeddedImageBlob(svg);
  const srcBlob =
    embedded ||
    new Blob([prepareSvgForRaster(svg, size)], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(srcBlob);

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        canvas.toBlob((blob) => {
          URL.revokeObjectURL(url);
          resolve(blob);
        }, 'image/png');
      } catch {
        URL.revokeObjectURL(url);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

export async function downloadAsImage(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type || 'image/png' });
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
    share?: (data: ShareData) => Promise<void>;
  };
  try {
    if (nav.canShare && nav.share && nav.canShare({ files: [file] })) {
      await nav.share({ files: [file], title: filename });
      return;
    }
  } catch {
    /* fall through */
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.type = file.type;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadSvgFile(svg: string, name: string) {
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  void downloadAsImage(blob, `${name}.svg`);
}

export async function fetchSvg(path: string): Promise<string> {
  const res = await fetch(path);
  return res.text();
}

