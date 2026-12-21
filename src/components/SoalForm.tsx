import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  GAYA_STIMULUS_OPTIONS,
  JENIS_ASESMEN_OPTIONS,
  MATA_PELAJARAN_SD,
  QUICK_PRESETS,
  TINGKAT_KESULITAN_OPTIONS,
  formatAlamatKop,
  formatKopJudulAsesmen,
  getFaseInfo,
} from '../data/curriculum';
import type {
  FormGambarItem,
  GayaStimulus,
  LevelKesulitan,
  SoalRequestInput,
  TargetBagianGambar,
} from '../types/soal';
import {
  extractDataUrlParts,
  processLogoFile,
  processQuestionImageFile,
} from '../utils/imageHelper';

const MAX_FORM_IMAGES = 4;

const TARGET_BAGIAN_OPTIONS: { value: TargetBagianGambar; label: string }[] = [
  { value: 'stimulus', label: 'Stimulus' },
  { value: 'pilihan_ganda', label: 'Pilihan Ganda' },
  { value: 'isian_singkat', label: 'Isian Singkat & Melengkapi' },
  { value: 'uraian', label: 'Uraian' },
];

interface LogoUploadFieldProps {
  id: string;
  label: string;
  helper: string;
  value: string;
  onChange: (dataUrl: string) => void;
  onError: (msg: string) => void;
}

function LogoUploadField({
  id,
  label,
  helper,
  value,
  onChange,
  onError,
}: LogoUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await processLogoFile(file);
      onChange(dataUrl);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Gagal memuat logo.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="border border-sky-100 rounded-xl p-3 bg-sky-50/40 hover:bg-sky-50/70 transition-colors">
      <div className="flex items-center gap-2.5">
        <div className="h-11 w-11 rounded-lg border border-sky-200/70 bg-white flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
          {value ? (
            <img
              src={value}
              alt={label}
              className="h-full w-full object-contain p-1"
            />
          ) : (
            <ImagePlus className="h-4 w-4 text-sky-400" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-800 truncate">{label}</p>
          <p className="text-[11px] text-slate-500 truncate">{helper}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 mt-2.5">
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFile}
          className="sr-only"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="flex-1 h-8 px-2.5 text-[11px] font-semibold rounded-lg border border-sky-200 bg-white hover:bg-sky-50 hover:border-sky-300 text-sky-700 transition-colors cursor-pointer whitespace-nowrap"
        >
          {busy ? 'Memuat...' : value ? 'Ganti Logo' : 'Unggah Logo'}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label={`Hapus ${label}`}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

interface SoalFormProps {
  value: SoalRequestInput;
  onChange: (next: SoalRequestInput) => void;
  onSubmit: () => void;
  onReset: () => void;
  isLoading: boolean;
  errorMessage: string | null;
}

interface NumberStepperProps {
  id: string;
  toggleId: string;
  label: string;
  helper: string;
  value: number;
  minEnabled: number;
  max: number;
  defaultOnCheck: number;
  onChange: (next: number) => void;
}

function NumberStepper({
  id,
  toggleId,
  label,
  helper,
  value,
  minEnabled,
  max,
  defaultOnCheck,
  onChange,
}: NumberStepperProps) {
  const lastPositiveRef = useRef<number>(value > 0 ? value : defaultOnCheck);
  if (value > 0) {
    lastPositiveRef.current = value;
  }
  const checked = value > 0;

  return (
    <div className="py-3 border-b border-sky-100/80 last:border-b-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <label
            htmlFor={toggleId}
            className="text-sm font-medium text-slate-900 cursor-pointer"
          >
            {label}
          </label>
          <p className="text-xs text-slate-500 mt-0.5">{helper}</p>
        </div>
        <input
          id={toggleId}
          type="checkbox"
          checked={checked}
          onChange={(e) => {
            if (e.target.checked) {
              const restored = Math.max(
                minEnabled,
                Math.min(max, lastPositiveRef.current || defaultOnCheck),
              );
              onChange(restored);
            } else {
              onChange(0);
            }
          }}
          className="h-4.5 w-4.5 accent-sky-600 rounded cursor-pointer shrink-0"
        />
      </div>

      {checked && (
        <div className="flex items-center justify-between gap-3 mt-2.5 pl-0.5">
          <label htmlFor={id} className="text-xs font-medium text-slate-600">
            Jumlah soal
          </label>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onChange(Math.max(minEnabled, value - 1))}
              disabled={value <= minEnabled}
              aria-label={`Kurangi jumlah ${label}`}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-sky-200/80 bg-white text-sky-700 hover:bg-sky-50 hover:border-sky-300 disabled:opacity-35 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              id={id}
              type="number"
              min={minEnabled}
              max={max}
              value={value}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                if (!Number.isFinite(parsed)) return;
                onChange(Math.max(minEnabled, Math.min(max, Math.round(parsed))));
              }}
              className="h-8 w-12 text-center text-sm font-bold tabular-nums font-mono rounded-lg border border-sky-200/80 bg-sky-50/40 text-sky-950"
            />
            <button
              type="button"
              onClick={() => onChange(Math.min(max, value + 1))}
              disabled={value >= max}
              aria-label={`Tambah jumlah ${label}`}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-sky-200/80 bg-white text-sky-700 hover:bg-sky-50 hover:border-sky-300 disabled:opacity-35 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function SoalForm({
  value,
  onChange,
  onSubmit,
  onReset,
  isLoading,
  errorMessage,
}: SoalFormProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [imageParamError, setImageParamError] = useState<string | null>(null);
  const [uploadingQuestionImage, setUploadingQuestionImage] = useState(false);
  const questionImageInputRef = useRef<HTMLInputElement | null>(null);
  const [isCustomMapel, setIsCustomMapel] = useState(
    !MATA_PELAJARAN_SD.includes(value.mataPelajaran) && value.mataPelajaran !== '',
  );
  const jumlahLogo = (value.logoPemerintah ? 1 : 0) + (value.logoSekolah ? 1 : 0);
  const gambarList = value.gambarSoal ?? [];

  const getMaxCountForTarget = (target: TargetBagianGambar): number => {
    switch (target) {
      case 'stimulus':
        return value.sertakanStimulus ? Math.max(1, value.jumlahStimulus) : 0;
      case 'pilihan_ganda':
        return value.jumlahPilihanGanda;
      case 'isian_singkat':
        return value.jumlahIsianSingkat;
      case 'uraian':
        return value.jumlahUraian;
    }
  };

  const getDefaultTarget = (): TargetBagianGambar => {
    if (value.jumlahPilihanGanda > 0) return 'pilihan_ganda';
    if (value.sertakanStimulus && value.jumlahStimulus > 0) return 'stimulus';
    if (value.jumlahIsianSingkat > 0) return 'isian_singkat';
    if (value.jumlahUraian > 0) return 'uraian';
    return 'pilihan_ganda';
  };

  const handleAddQuestionImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setImageParamError(null);
    setUploadingQuestionImage(true);
    try {
      const remaining = MAX_FORM_IMAGES - gambarList.length;
      if (remaining <= 0) {
        setImageParamError(`Maksimal ${MAX_FORM_IMAGES} gambar per paket soal.`);
        return;
      }
      const nextItems: FormGambarItem[] = [];
      let nextIdx = gambarList.length + 1;
      for (const file of files.slice(0, remaining)) {
        const processed = await processQuestionImageFile(file);
        const { mimeType } = extractDataUrlParts(processed.dataUrl);
        const defaultTarget = getDefaultTarget();
        const usedIds = new Set([...gambarList, ...nextItems].map((g) => g.id));
        while (usedIds.has(`GAMBAR-${nextIdx}`)) nextIdx++;
        nextItems.push({
          id: `GAMBAR-${nextIdx}`,
          image: processed,
          mimeType,
          targetBagian: defaultTarget,
          jumlahSoal: 1,
          keterangan: '',
        });
        nextIdx++;
      }
      update('gambarSoal', [...gambarList, ...nextItems]);
    } catch (err) {
      setImageParamError(
        err instanceof Error ? err.message : 'Gagal memuat gambar.',
      );
    } finally {
      setUploadingQuestionImage(false);
      if (questionImageInputRef.current) questionImageInputRef.current.value = '';
    }
  };

  const updateGambarItem = (id: string, patch: Partial<FormGambarItem>) => {
    const nextList = gambarList.map((item) =>
      item.id === id ? { ...item, ...patch } : item,
    );
    // Auto-enable stimulus if user chooses Stimulus target
    if (patch.targetBagian === 'stimulus' && !value.sertakanStimulus) {
      onChange({
        ...value,
        sertakanStimulus: true,
        jumlahStimulus: Math.max(1, value.jumlahStimulus),
        gambarSoal: nextList,
      });
      return;
    }
    update('gambarSoal', nextList);
  };

  const removeGambarItem = (id: string) => {
    update(
      'gambarSoal',
      gambarList.filter((item) => item.id !== id),
    );
  };

  const faseInfo = getFaseInfo(value.kelas);
  const totalSoal =
    value.jumlahPilihanGanda + value.jumlahIsianSingkat + value.jumlahUraian;
  const estimasiSkor =
    value.jumlahPilihanGanda * 1 +
    value.jumlahIsianSingkat * 2 +
    value.jumlahUraian * 4;

  const isFormComplete =
    value.mataPelajaran.trim().length > 0 &&
    value.tujuanPembelajaran.trim().length > 0 &&
    value.materiPokok.trim().length > 0 &&
    value.indikatorKetercapaian.trim().length > 0 &&
    totalSoal >= 1 &&
    totalSoal <= 35;

  const update = <K extends keyof SoalRequestInput>(
    key: K,
    nextVal: SoalRequestInput[K],
  ) => {
    onChange({ ...value, [key]: nextVal });
  };

  const handleMapelSelect = (selected: string) => {
    if (selected === 'Lainnya') {
      setIsCustomMapel(true);
      update('mataPelajaran', '');
    } else {
      setIsCustomMapel(false);
      update('mataPelajaran', selected);
    }
  };

  const handlePresetClick = (presetData: Partial<SoalRequestInput>) => {
    const nextMapel = presetData.mataPelajaran ?? value.mataPelajaran;
    setIsCustomMapel(!MATA_PELAJARAN_SD.includes(nextMapel));
    onChange({ ...value, ...presetData });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoading) {
      onSubmit();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-sky-100 shadow-[0_2px_4px_rgba(15,23,42,0.03),0_12px_32px_-12px_rgba(2,132,199,0.14)] overflow-hidden print-hidden"
    >
      <div className="px-6 sm:px-7 pt-6 pb-5 bg-gradient-to-br from-sky-50/90 via-white to-teal-50/50 border-b border-sky-100/90 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Parameter Paket Soal
          </h1>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            Lengkapi komponen kurikulum untuk membuat naskah soal lengkap dalam satu klik.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 px-3 py-1.5 rounded-lg bg-white border border-sky-200/80 hover:bg-sky-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      <div className="px-6 sm:px-7 pb-7">
        {/* Contoh cepat */}
        <div className="py-4 border-b border-sky-100/80">
          <p className="text-xs font-semibold text-slate-700 mb-2.5">
            Muat contoh cepat
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePresetClick(preset.data)}
                className="text-left px-3.5 py-2.5 rounded-xl border border-slate-200/90 bg-slate-50/50 hover:bg-sky-50/80 hover:border-sky-300 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-150 cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-900 truncate">
                  {preset.label}
                </div>
                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                  {preset.sublabel}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-5 pt-5">
          {/* Mata Pelajaran */}
          <div>
            <label
              htmlFor="mapel-select"
              className="block text-sm font-semibold text-slate-900 mb-1.5"
            >
              Mata Pelajaran
            </label>
            <select
              id="mapel-select"
              value={isCustomMapel ? 'Lainnya' : value.mataPelajaran}
              onChange={(e) => handleMapelSelect(e.target.value)}
              className="w-full h-10 px-3 text-sm font-medium rounded-xl border border-slate-200 bg-white text-slate-900 hover:border-sky-300 focus:border-sky-500 transition-colors"
            >
              {MATA_PELAJARAN_SD.map((mapel) => (
                <option key={mapel} value={mapel}>
                  {mapel}
                </option>
              ))}
            </select>
            {isCustomMapel && (
              <input
                type="text"
                value={value.mataPelajaran}
                onChange={(e) => update('mataPelajaran', e.target.value)}
                placeholder="Ketik nama mata pelajaran..."
                className="mt-2 w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 hover:border-sky-300"
                required
              />
            )}
          </div>

        {/* Kelas & Semester */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-7">
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="text-sm font-semibold text-slate-900">Kelas</span>
              <span className="text-xs font-medium text-sky-700">
                {faseInfo.fase} · {faseInfo.jumlahOpsi} opsi PG
              </span>
            </div>
            <div
              className="grid grid-cols-6 gap-1 p-1 bg-sky-50/90 border border-sky-100 rounded-xl"
              role="radiogroup"
              aria-label="Pilih Kelas SD"
            >
              {[1, 2, 3, 4, 5, 6].map((k) => {
                const active = value.kelas === k;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => update('kelas', k)}
                    className={`h-8 text-sm font-bold tabular-nums rounded-lg transition-all duration-150 cursor-pointer ${
                      active
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-sky-700 hover:bg-white/70'
                    }`}
                  >
                    {k}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-5">
            <span className="block text-sm font-semibold text-slate-900 mb-1.5">
              Semester
            </span>
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-sky-50/90 border border-sky-100 rounded-xl"
              role="radiogroup"
              aria-label="Pilih Semester"
            >
              {[
                { val: 1 as const, label: 'Smt 1' },
                { val: 2 as const, label: 'Smt 2' },
              ].map((s) => {
                const active = value.semester === s.val;
                return (
                  <button
                    key={s.val}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => update('semester', s.val)}
                    className={`h-8 text-xs font-bold whitespace-nowrap rounded-lg transition-all duration-150 cursor-pointer ${
                      active
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-sky-700 hover:bg-white/70'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Capaian Pembelajaran */}
        <div>
          <div className="flex items-baseline justify-between mb-1.5">
            <label
              htmlFor="capaian-pembelajaran"
              className="block text-sm font-semibold text-slate-900"
            >
              Capaian Pembelajaran (CP)
            </label>
            <span className="text-[11px] text-slate-500">Opsional</span>
          </div>
          <textarea
            id="capaian-pembelajaran"
            rows={4}
            value={value.capaianPembelajaran ?? ''}
            onChange={(e) => update('capaianPembelajaran', e.target.value)}
            placeholder="Contoh: Pada akhir Fase B, peserta didik dapat menunjukkan pemahaman dan intuisi bilangan pada pecahan serta mengenali pecahan senilai menggunakan gambar dan simbol matematika."
            className="w-full min-h-[112px] px-3.5 py-3 text-sm leading-relaxed rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 hover:border-sky-300 transition-colors resize-y"
          />
        </div>

        {/* Tujuan Pembelajaran */}
        <div>
          <label
            htmlFor="tujuan-pembelajaran"
            className="block text-sm font-semibold text-slate-900 mb-1.5"
          >
            Tujuan Pembelajaran (TP)
          </label>
          <textarea
            id="tujuan-pembelajaran"
            rows={4}
            value={value.tujuanPembelajaran}
            onChange={(e) => update('tujuanPembelajaran', e.target.value)}
            placeholder="Contoh: Peserta didik dapat membandingkan pecahan sederhana dan menentukan pecahan senilai melalui konteks sehari-hari."
            className="w-full min-h-[112px] px-3.5 py-3 text-sm leading-relaxed rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 hover:border-sky-300 transition-colors resize-y"
            required
          />
        </div>

        {/* Materi Pokok / Konteks */}
        <div>
          <label
            htmlFor="materi-pokok"
            className="block text-sm font-semibold text-slate-900 mb-1.5"
          >
            Materi Pokok atau Konteks Pembelajaran
          </label>
          <textarea
            id="materi-pokok"
            rows={3}
            value={value.materiPokok}
            onChange={(e) => update('materiPokok', e.target.value)}
            placeholder="Contoh: Pecahan senilai dan pembagian makanan di kantin sekolah."
            className="w-full min-h-[84px] px-3.5 py-3 text-sm leading-relaxed rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 hover:border-sky-300 transition-colors resize-y"
            required
          />
        </div>

        {/* Indikator Ketercapaian */}
        <div>
          <label
            htmlFor="indikator-ketercapaian"
            className="block text-sm font-semibold text-slate-900 mb-1.5"
          >
            Indikator Ketercapaian / Bukti Belajar
          </label>
          <textarea
            id="indikator-ketercapaian"
            rows={4}
            value={value.indikatorKetercapaian}
            onChange={(e) => update('indikatorKetercapaian', e.target.value)}
            placeholder="Contoh: Menentukan pecahan senilai, membandingkan dua pecahan dengan tanda >, <, atau =, dan menyelesaikan soal cerita."
            className="w-full min-h-[112px] px-3.5 py-3 text-sm leading-relaxed rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 hover:border-sky-300 transition-colors resize-y"
            required
          />
        </div>

        {/* Bentuk & Jumlah Soal */}
        <div className="pt-4 border-t border-sky-100">
          <div className="flex items-baseline justify-between mb-2">
            <h2 className="text-sm font-bold text-slate-900">
              Bentuk dan Jumlah Soal
            </h2>
            <span className="text-xs font-medium text-sky-700 tabular-nums">
              {totalSoal} butir · skor maks {estimasiSkor}
            </span>
          </div>

          {/* Stimulus */}
          <div className="py-3 border-b border-sky-100/80">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <label
                  htmlFor="toggle-stimulus"
                  className="text-sm font-medium text-slate-900 cursor-pointer"
                >
                  Sertakan Stimulus
                </label>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bacaan, tabel, atau kasus terpadu sebagai pengantar soal.
                </p>
              </div>
              <input
                id="toggle-stimulus"
                type="checkbox"
                checked={value.sertakanStimulus}
                onChange={(e) => update('sertakanStimulus', e.target.checked)}
                className="h-4.5 w-4.5 accent-sky-600 rounded cursor-pointer shrink-0"
              />
            </div>

            {value.sertakanStimulus && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mt-3">
                <div className="sm:col-span-8">
                  <label
                    htmlFor="gaya-stimulus"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Bentuk Stimulus
                  </label>
                  <select
                    id="gaya-stimulus"
                    value={value.gayaStimulus}
                    onChange={(e) =>
                      update('gayaStimulus', e.target.value as GayaStimulus)
                    }
                    className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-900 hover:border-sky-300"
                  >
                    {GAYA_STIMULUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-4">
                  <label
                    htmlFor="jumlah-stimulus"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Jumlah
                  </label>
                  <select
                    id="jumlah-stimulus"
                    value={value.jumlahStimulus}
                    onChange={(e) =>
                      update('jumlahStimulus', Number(e.target.value))
                    }
                    className="w-full h-9 px-2.5 text-xs tabular-nums rounded-lg border border-slate-200 bg-white text-slate-900 hover:border-sky-300"
                  >
                    <option value={1}>1 teks</option>
                    <option value={2}>2 teks</option>
                    <option value={3}>3 teks</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <NumberStepper
            id="jumlah-pg"
            toggleId="toggle-pg"
            label="Pilihan Ganda Biasa"
            helper={`${faseInfo.jumlahOpsi} opsi (${value.kelas <= 2 ? 'A–C' : 'A–D'}) · bobot 1 poin`}
            value={value.jumlahPilihanGanda}
            minEnabled={1}
            max={20}
            defaultOnCheck={5}
            onChange={(next) => update('jumlahPilihanGanda', next)}
          />

          <NumberStepper
            id="jumlah-isian"
            toggleId="toggle-isian"
            label="Isian Singkat & Melengkapi"
            helper="Kalimat rumpang / jawaban pendek · bobot 2 poin"
            value={value.jumlahIsianSingkat}
            minEnabled={1}
            max={15}
            defaultOnCheck={3}
            onChange={(next) => update('jumlahIsianSingkat', next)}
          />

          <NumberStepper
            id="jumlah-uraian"
            toggleId="toggle-uraian"
            label="Uraian"
            helper="Dengan contoh jawaban & rubrik · bobot 4 poin"
            value={value.jumlahUraian}
            minEnabled={1}
            max={10}
            defaultOnCheck={2}
            onChange={(next) => update('jumlahUraian', next)}
          />

          {totalSoal > 35 && (
            <p className="mt-2 text-xs text-red-700 font-medium">
              Maksimal 35 butir soal per paket agar hasil kisi-kisi dan pembahasan tetap rapi.
            </p>
          )}
          {totalSoal < 1 && (
            <p className="mt-2 text-xs text-red-700 font-medium">
              Pilih minimal 1 butir soal untuk membuat paket.
            </p>
          )}
        </div>

        {/* Gambar Pendukung Soal (Multimodal AI) */}
        <div className="pt-4 border-t border-sky-100">
          <div className="flex items-start justify-between gap-3 mb-2.5">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Gambar Pendukung Soal (Opsional)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Unggah gambar agar pertanyaan yang dibuat AI menyesuaikan isi gambar, lalu tentukan bagian dan jumlah soal yang memakainya.
              </p>
            </div>
            <span className="text-xs font-medium text-sky-700 tabular-nums shrink-0 pt-0.5">
              {gambarList.length}/{MAX_FORM_IMAGES}
            </span>
          </div>

          <input
            ref={questionImageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            onChange={handleAddQuestionImage}
            className="sr-only"
          />

          {gambarList.length > 0 && (
            <div className="space-y-3 mb-3">
              {gambarList.map((item, idx) => {
                const maxForTarget = getMaxCountForTarget(item.targetBagian);
                const clampedJumlah =
                  maxForTarget > 0 ? Math.min(item.jumlahSoal, maxForTarget) : 0;
                const autoPosLabel =
                  item.image.position === 'atas'
                    ? 'Otomatis: Atas · Besar'
                    : 'Otomatis: Samping · Sedang';

                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-sky-100 bg-sky-50/40 space-y-2.5"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-14 w-16 rounded-md border border-slate-200 bg-white overflow-hidden shrink-0 flex items-center justify-center">
                        <img
                          src={item.image.dataUrl}
                          alt={item.keterangan || `Gambar ${idx + 1}`}
                          className="h-full w-full object-contain p-0.5"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 font-mono">
                            {item.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeGambarItem(item.id)}
                            aria-label={`Hapus ${item.id}`}
                            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {autoPosLabel}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <div className="sm:col-span-7">
                        <label
                          htmlFor={`target-${item.id}`}
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          Pasang pada bagian
                        </label>
                        <select
                          id={`target-${item.id}`}
                          value={item.targetBagian}
                          onChange={(e) => {
                            const nextTarget = e.target.value as TargetBagianGambar;
                            const nextMax =
                              nextTarget === 'stimulus'
                                ? Math.max(1, value.jumlahStimulus)
                                : nextTarget === 'pilihan_ganda'
                                  ? value.jumlahPilihanGanda
                                  : nextTarget === 'isian_singkat'
                                    ? value.jumlahIsianSingkat
                                    : value.jumlahUraian;
                            updateGambarItem(item.id, {
                              targetBagian: nextTarget,
                              jumlahSoal:
                                nextMax > 0
                                  ? Math.min(item.jumlahSoal, nextMax)
                                  : 1,
                            });
                          }}
                          className="w-full h-8 px-2 text-xs rounded-md border border-slate-300 bg-white text-slate-900"
                        >
                          {TARGET_BAGIAN_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-5">
                        <label
                          htmlFor={`jml-${item.id}`}
                          className="block text-[11px] font-medium text-slate-700 mb-1"
                        >
                          {item.targetBagian === 'stimulus'
                            ? 'Jumlah stimulus'
                            : 'Jumlah soal'}
                        </label>
                        <select
                          id={`jml-${item.id}`}
                          value={clampedJumlah || 1}
                          disabled={maxForTarget < 1}
                          onChange={(e) =>
                            updateGambarItem(item.id, {
                              jumlahSoal: Number(e.target.value),
                            })
                          }
                          className="w-full h-8 px-2 text-xs tabular-nums rounded-md border border-slate-300 bg-white text-slate-900 disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          {maxForTarget < 1 ? (
                            <option value={0}>0 (tambah soal dulu)</option>
                          ) : (
                            Array.from({ length: maxForTarget }, (_, i) => i + 1).map(
                              (n) => (
                                <option key={n} value={n}>
                                  {n} {item.targetBagian === 'stimulus' ? 'stimulus' : 'soal'}
                                </option>
                              ),
                            )
                          )}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor={`ket-${item.id}`}
                        className="block text-[11px] font-medium text-slate-700 mb-1"
                      >
                        Keterangan / fokus gambar (opsional)
                      </label>
                      <input
                        id={`ket-${item.id}`}
                        type="text"
                        value={item.keterangan}
                        onChange={(e) =>
                          updateGambarItem(item.id, { keterangan: e.target.value })
                        }
                        placeholder="Contoh: Bangun persegi panjang 8 cm x 5 cm / Diagram siklus air"
                        className="w-full h-8 px-2.5 text-xs rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                      />
                    </div>

                    {maxForTarget < 1 && (
                      <p className="text-[11px] text-amber-800">
                        Jumlah soal pada bagian ini masih 0. Naikkan jumlahnya di atas agar gambar dapat digunakan.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {gambarList.length < MAX_FORM_IMAGES && (
            <button
              type="button"
              disabled={uploadingQuestionImage}
              onClick={() => questionImageInputRef.current?.click()}
              className="w-full h-10 inline-flex items-center justify-center gap-2 px-3 rounded-xl border border-dashed border-sky-300 bg-sky-50/50 hover:bg-sky-100/70 hover:border-sky-400 text-xs font-semibold text-sky-700 hover:text-sky-800 transition-colors cursor-pointer"
            >
              <ImagePlus className="h-4 w-4" />
              {uploadingQuestionImage
                ? 'Memproses gambar...'
                : gambarList.length === 0
                  ? 'Unggah Gambar untuk Soal'
                  : 'Tambah Gambar Lain'}
            </button>
          )}

          {imageParamError && (
            <p className="mt-1.5 text-[11px] text-red-700">{imageParamError}</p>
          )}
        </div>

        {/* Pengaturan Naskah Opsional */}
        <div className="pt-3 border-t border-sky-100">
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="w-full flex items-center justify-between py-2 text-sm font-semibold text-slate-700 hover:text-sky-700 transition-colors cursor-pointer"
          >
            <span>
              Pengaturan kop naskah &amp; tingkat kesulitan
              {jumlahLogo > 0 && (
                <span className="ml-1.5 text-xs font-medium text-sky-600">
                  · {jumlahLogo} logo
                </span>
              )}
            </span>
            {showAdvanced ? (
              <ChevronUp className="h-4 w-4 text-sky-600" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {showAdvanced && (
            <div className="space-y-3.5 pt-3">
              {/* Logo Kop Surat */}
              <div>
                <p className="text-xs font-medium text-slate-700 mb-1.5">
                  Logo Kop Soal
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <LogoUploadField
                    id="logo-pemerintah"
                    label="Logo Pemerintah"
                    helper="Posisi kiri kop"
                    value={value.logoPemerintah}
                    onChange={(dataUrl) => {
                      setLogoError(null);
                      update('logoPemerintah', dataUrl);
                    }}
                    onError={setLogoError}
                  />
                  <LogoUploadField
                    id="logo-sekolah"
                    label="Logo Sekolah"
                    helper="Posisi kanan kop"
                    value={value.logoSekolah}
                    onChange={(dataUrl) => {
                      setLogoError(null);
                      update('logoSekolah', dataUrl);
                    }}
                    onError={setLogoError}
                  />
                </div>
                {logoError && (
                  <p className="mt-1.5 text-[11px] text-red-700">{logoError}</p>
                )}
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Logo otomatis tersimpan di peramban ini dan langsung tampil pada kop soal serta unduhan Word.
                </p>
              </div>

              {/* Pratinjau langsung bentuk Kop Resmi */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <p className="text-[11px] font-semibold text-sky-700 mb-2">
                  Pratinjau Kop Soal
                </p>
                <div className="font-serif text-slate-900">
                  <div className="grid grid-cols-[44px_1fr_44px] items-center gap-2 pb-1.5">
                    <div className="flex items-center justify-center">
                      {value.logoPemerintah ? (
                        <img
                          src={value.logoPemerintah}
                          alt="Pratinjau Logo Pemerintah"
                          className="h-10 w-10 object-contain"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded border border-dashed border-slate-300 bg-slate-50" />
                      )}
                    </div>
                    <div className="text-center min-w-0 leading-tight">
                      {value.namaInstansi && (
                        <p className="text-[9.5px] font-bold uppercase tracking-wide truncate">
                          {value.namaInstansi}
                        </p>
                      )}
                      {value.namaDinas && (
                        <p className="text-[9.5px] font-bold uppercase tracking-wide truncate">
                          {value.namaDinas}
                        </p>
                      )}
                      {value.namaSekolah && (
                        <p className="text-[11px] font-bold uppercase tracking-wide truncate">
                          {value.namaSekolah}
                        </p>
                      )}
                      {value.alamatSekolah && (
                        <p className="text-[8px] text-slate-700 mt-0.5 truncate">
                          {formatAlamatKop(value.alamatSekolah)}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-center">
                      {value.logoSekolah ? (
                        <img
                          src={value.logoSekolah}
                          alt="Pratinjau Logo Sekolah"
                          className="h-10 w-10 object-contain"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded border border-dashed border-slate-300 bg-slate-50" />
                      )}
                    </div>
                  </div>
                  <div className="border-t-2 border-b border-slate-900 h-[4px]" />
                  <div className="text-center mt-1.5 leading-tight">
                    <p className="text-[9.5px] font-bold uppercase">
                      {formatKopJudulAsesmen(value.jenisAsesmen, value.semester)}
                    </p>
                    <p className="text-[9px] font-bold uppercase">
                      TAHUN PELAJARAN {value.tahunAjaran || '2026/2027'}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="nama-instansi"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Nama Pemerintah / Kabupaten
                </label>
                <input
                  id="nama-instansi"
                  type="text"
                  value={value.namaInstansi}
                  onChange={(e) => update('namaInstansi', e.target.value)}
                  placeholder="PEMERINTAH KABUPATEN LUWU UTARA"
                  className="w-full h-9 px-3 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="nama-dinas"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Nama Dinas
                </label>
                <input
                  id="nama-dinas"
                  type="text"
                  value={value.namaDinas}
                  onChange={(e) => update('namaDinas', e.target.value)}
                  placeholder="DINAS PENDIDIKAN DAN KEBUDAYAAN"
                  className="w-full h-9 px-3 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="nama-sekolah"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Nama Sekolah
                  </label>
                  <input
                    id="nama-sekolah"
                    type="text"
                    value={value.namaSekolah}
                    onChange={(e) => update('namaSekolah', e.target.value)}
                    placeholder="UPT SD NEGERI 029 BENTENNA"
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="nama-guru"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Nama Penyusun / Guru
                  </label>
                  <input
                    id="nama-guru"
                    type="text"
                    value={value.namaGuru}
                    onChange={(e) => update('namaGuru', e.target.value)}
                    placeholder="Opsional"
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="alamat-sekolah"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Alamat Sekolah
                </label>
                <input
                  id="alamat-sekolah"
                  type="text"
                  value={value.alamatSekolah}
                  onChange={(e) => update('alamatSekolah', e.target.value)}
                  placeholder="Jl. Trans Sulawesi Desa Baebunta Kec. Baebunta Kab. Luwu Utara"
                  className="w-full h-9 px-3 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
                />
              </div>

              <div>
                <label
                  htmlFor="tingkat-kesulitan"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Proporsi Tingkat Kesulitan
                </label>
                <select
                  id="tingkat-kesulitan"
                  value={value.tingkatKesulitan}
                  onChange={(e) =>
                    update('tingkatKesulitan', e.target.value as LevelKesulitan)
                  }
                  className="w-full h-9 px-3 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
                >
                  {TINGKAT_KESULITAN_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label} — {t.desc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="jenis-asesmen"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Jenis Asesmen
                </label>
                <select
                  id="jenis-asesmen"
                  value={value.jenisAsesmen}
                  onChange={(e) => update('jenisAsesmen', e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
                >
                  {JENIS_ASESMEN_OPTIONS.map((j) => (
                    <option key={j} value={j}>
                      {j}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="alokasi-waktu"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Alokasi Waktu
                  </label>
                  <input
                    id="alokasi-waktu"
                    type="text"
                    value={value.alokasiWaktu}
                    onChange={(e) => update('alokasiWaktu', e.target.value)}
                    placeholder="60 Menit"
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tahun-ajaran"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Tahun Pelajaran
                  </label>
                  <input
                    id="tahun-ajaran"
                    type="text"
                    value={value.tahunAjaran}
                    onChange={(e) => update('tahunAjaran', e.target.value)}
                    placeholder="2026/2027"
                    className="w-full h-9 px-3 text-xs rounded-lg border border-slate-300 bg-white text-slate-900"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs leading-relaxed text-red-800"
          >
            <strong className="font-semibold">Gagal membuat soal:</strong>{' '}
            {errorMessage}
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading || !isFormComplete}
            className="w-full h-12 inline-flex items-center justify-center gap-2 px-5 rounded-xl bg-gradient-to-r from-sky-600 via-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none disabled:cursor-not-allowed text-white text-sm font-bold shadow-[0_8px_22px_-6px_rgba(2,132,199,0.55)] hover:-translate-y-0.5 transition-all duration-150 cursor-pointer whitespace-nowrap"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyusun Paket Soal...
              </>
            ) : (
              'Buat Paket Soal'
            )}
          </button>
          <p className="text-[11px] text-slate-500 text-center mt-2.5">
            Menghasilkan stimulus, soal, kisi-kisi, kunci jawaban, dan pembahasan sekaligus.
          </p>
        </div>
        </div>
      </div>
    </form>
  );
}
