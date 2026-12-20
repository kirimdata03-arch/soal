import { useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import type { ImagePosition, ImageSize, QuestionImage } from '../types/soal';
import { processQuestionImageFile } from '../utils/imageHelper';

interface ImageAttachButtonProps {
  hasImage: boolean;
  onAttach: (image: QuestionImage) => void;
  label?: string;
}

export function ImageAttachButton({
  hasImage,
  onAttach,
  label,
}: ImageAttachButtonProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const processed = await processQuestionImageFile(file);
      onAttach(processed);
    } catch {
      // Invalid file silently ignored; user can pick another image
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleChange}
        className="sr-only"
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="print-hidden opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-1 text-[11px] font-sans font-medium text-slate-500 hover:text-sky-700 px-2 py-1 rounded-md hover:bg-sky-50 transition-opacity shrink-0 cursor-pointer whitespace-nowrap"
        title={hasImage ? 'Ganti gambar' : 'Tambahkan gambar'}
      >
        <ImagePlus className="h-3 w-3" />
        {busy ? 'Memuat...' : label ?? (hasImage ? 'Ganti Gambar' : 'Gambar')}
      </button>
    </>
  );
}

interface QuestionImageFigureProps {
  image: QuestionImage;
  onUpdate: (next: QuestionImage) => void;
  onRemove: () => void;
  allowSide?: boolean;
}

function getSizeClasses(size: ImageSize, position: ImagePosition): string {
  if (position === 'samping') {
    if (size === 'kecil') return 'w-[125px] max-h-[125px]';
    if (size === 'besar') return 'w-[260px] max-h-[240px]';
    return 'w-[190px] max-h-[180px]';
  }
  if (size === 'kecil') return 'max-w-[160px] max-h-[150px]';
  if (size === 'besar') return 'max-w-[460px] max-h-[320px]';
  return 'max-w-[290px] max-h-[230px]';
}

export function QuestionImageFigure({
  image,
  onUpdate,
  onRemove,
  allowSide = true,
}: QuestionImageFigureProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [showControls, setShowControls] = useState(false);

  const handleReplace = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await processQuestionImageFile(file);
      onUpdate({
        ...processed,
        caption: image.caption ?? '',
      });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const positionOptions: { value: ImagePosition; label: string }[] = allowSide
    ? [
        { value: 'atas', label: 'Atas' },
        { value: 'samping', label: 'Samping' },
        { value: 'bawah', label: 'Bawah' },
      ]
    : [
        { value: 'atas', label: 'Atas' },
        { value: 'bawah', label: 'Bawah' },
      ];

  const sizeOptions: { value: ImageSize; label: string }[] = [
    { value: 'kecil', label: 'Kecil' },
    { value: 'sedang', label: 'Sedang' },
    { value: 'besar', label: 'Besar' },
  ];

  const imgWidthClass = getSizeClasses(image.size, image.position);

  return (
    <figure
      className={`print-avoid-break ${
        image.position === 'samping' ? 'shrink-0' : 'my-3'
      }`}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
    >
      <div
        className={`relative inline-block max-w-full ${
          image.position === 'samping' ? 'w-full sm:w-auto' : ''
        }`}
      >
        <img
          src={image.dataUrl}
          alt={image.caption || 'Gambar soal'}
          className={`block object-contain rounded border border-slate-200 bg-white ${imgWidthClass}`}
        />
      </div>

      {image.caption && (
        <figcaption className="mt-1 font-sans text-[11px] italic text-slate-600 max-w-[320px]">
          {image.caption}
        </figcaption>
      )}

      {/* Compact layout toolbar (hidden on print) */}
      <div
        className={`print-hidden mt-2 p-2.5 rounded-xl border border-sky-100 bg-sky-50/70 font-sans space-y-2 transition-opacity ${
          showControls ? 'opacity-100' : 'opacity-85 sm:opacity-65 hover:opacity-100 focus-within:opacity-100'
        } ${image.position === 'samping' ? 'w-[220px] max-w-full' : 'max-w-[440px]'}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 bg-white border border-sky-100 p-0.5 rounded-lg">
            {positionOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdate({ ...image, position: opt.value })}
                className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  image.position === opt.value
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-sky-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 bg-white border border-sky-100 p-0.5 rounded-lg">
            {sizeOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdate({ ...image, size: opt.value })}
                className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  image.size === opt.value
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-sky-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={image.caption ?? ''}
            onChange={(e) => onUpdate({ ...image, caption: e.target.value })}
            placeholder="Keterangan gambar (opsional)"
            className="flex-1 min-w-0 h-7 px-2 text-[11px] rounded-md border border-sky-200/80 bg-white text-slate-800 placeholder:text-slate-400"
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleReplace}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Ganti gambar"
            aria-label="Ganti gambar"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-sky-200/80 bg-white text-sky-700 hover:bg-sky-50 cursor-pointer shrink-0"
          >
            <ImagePlus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            title="Hapus gambar"
            aria-label="Hapus gambar"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:text-red-700 hover:border-red-200 hover:bg-red-50 cursor-pointer shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </figure>
  );
}
