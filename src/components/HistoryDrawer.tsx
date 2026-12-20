import { Trash2, X } from 'lucide-react';
import type { GeneratedSoalPackage } from '../types/soal';

interface HistoryDrawerProps {
  open: boolean;
  onClose: () => void;
  items: GeneratedSoalPackage[];
  activeId: string | null;
  onSelect: (pkg: GeneratedSoalPackage) => void;
  onDelete: (id: string) => void;
}

function formatTanggal(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function HistoryDrawer({
  open,
  onClose,
  items,
  activeId,
  onSelect,
  onDelete,
}: HistoryDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end print-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Riwayat Paket Soal"
    >
      <div
        className="fixed inset-0 bg-sky-950/25 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-md bg-white h-full border-l border-sky-100 shadow-[0_0_40px_rgba(12,74,110,0.16)] flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 bg-gradient-to-br from-sky-50/90 via-white to-teal-50/50 border-b border-sky-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Riwayat Paket Soal
            </h2>
            <p className="text-xs text-sky-700 mt-0.5 tabular-nums font-medium">
              {items.length} paket tersimpan di peramban ini
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup riwayat"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-sky-700 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll divide-y divide-sky-100/80">
          {items.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Belum ada riwayat tersimpan
              </p>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Setiap paket soal yang berhasil dibuat akan otomatis tersimpan di sini agar mudah dibuka dan dicetak ulang.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const total =
                item.pilihanGanda.length +
                item.isianSingkat.length +
                item.uraian.length;
              const isActive = item.id === activeId;
              return (
                <div
                  key={item.id}
                  className={`px-6 py-4 flex items-start justify-between gap-3 transition-colors ${
                    isActive ? 'bg-sky-50/80' : 'hover:bg-sky-50/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className="flex-1 text-left min-w-0 cursor-pointer"
                  >
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {item.input.mataPelajaran} · Kelas {item.input.kelas}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">
                      {item.input.materiPokok}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
                      Smt {item.input.semester} · {total} butir · {formatTanggal(item.createdAt)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label={`Hapus paket ${item.input.mataPelajaran} kelas ${item.input.kelas}`}
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
