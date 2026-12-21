import type { QuestionImage } from '../types/soal';

const KOP_STORAGE_KEY = 'rakitsoal_sd_kop_v1';

export interface SavedKopSettings {
  namaInstansi: string;
  namaDinas: string;
  namaSekolah: string;
  alamatSekolah: string;
  logoPemerintah: string;
  logoSekolah: string;
  namaGuru: string;
  tahunAjaran: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Format gambar tidak dapat dimuat.'));
    img.src = src;
  });
}

export async function processLogoFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar berformat PNG, JPG, atau WebP.');
  }
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);
  const maxDim = 280;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const scale = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawUrl;

  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  // Preserve transparency for PNG/WebP logos
  if (file.type === 'image/png' || file.type === 'image/webp') {
    return canvas.toDataURL('image/png');
  }
  return canvas.toDataURL('image/jpeg', 0.88);
}

export async function processQuestionImageFile(file: File): Promise<QuestionImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar berformat PNG, JPG, atau WebP.');
  }
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);

  const aspectRatio = img.height > 0 ? img.width / img.height : 1;
  const maxDim = 840;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const scale = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  let dataUrl = rawUrl;
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    dataUrl =
      file.type === 'image/png' || file.type === 'image/webp'
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', 0.8);
  }

  // Smart auto-layout based on image shape
  const isWide = aspectRatio > 1.45;
  return {
    dataUrl,
    position: isWide ? 'atas' : 'samping',
    size: isWide ? 'besar' : 'sedang',
    aspectRatio: Number(aspectRatio.toFixed(2)),
    caption: '',
  };
}

export function extractDataUrlParts(dataUrl: string): {
  mimeType: string;
  base64: string;
} {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Format gambar tidak didukung.');
  }
  return {
    mimeType: match[1].toLowerCase(),
    base64: match[2],
  };
}

export function loadKopSettings(): Partial<SavedKopSettings> {
  try {
    const raw = window.localStorage.getItem(KOP_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function saveKopSettings(settings: SavedKopSettings): void {
  try {
    window.localStorage.setItem(KOP_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors silently
  }
}
