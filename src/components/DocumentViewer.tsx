import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Pencil,
  Printer,
  RefreshCw,
  X,
} from 'lucide-react';
import type {
  ActiveDocumentTab,
  GeneratedSoalPackage,
  IsianSingkatItem,
  PilihanGandaItem,
  QuestionImage,
  UraianItem,
} from '../types/soal';
import {
  formatAlamatKop,
  formatKelasTerbilang,
  formatKopJudulAsesmen,
} from '../data/curriculum';
import {
  ImageAttachButton,
  QuestionImageFigure,
} from './QuestionImageControl';

const EMPTY_STATE_IMAGE =
  '/src/assets/images/bright_teacher_studio_desk_1797792967606.jpg';

const LOADING_MESSAGES = [
  'Menyusun stimulus dan konteks bacaan yang sesuai jenjang kelas...',
  'Merangkai butir soal pilihan ganda, isian singkat, dan uraian...',
  'Memverifikasi ketepatan kunci jawaban serta menyusun kisi-kisi...',
  'Menyempurnakan pembahasan dan rubrik penskoran siap cetak...',
];

interface DocumentViewerProps {
  paket: GeneratedSoalPackage | null;
  activeTab: ActiveDocumentTab;
  onTabChange: (tab: ActiveDocumentTab) => void;
  isLoading: boolean;
  onRegenerate: () => void;
  onCopyText: () => void;
  onDownloadWord: () => void;
  onPrint: () => void;
  onUpdatePackage: (updated: GeneratedSoalPackage, silent?: boolean) => void;
  copied: boolean;
}

type EditingTarget =
  | { type: 'pg'; nomor: number }
  | { type: 'isian'; nomor: number }
  | { type: 'uraian'; nomor: number }
  | null;

export function DocumentViewer({
  paket,
  activeTab,
  onTabChange,
  isLoading,
  onRegenerate,
  onCopyText,
  onDownloadWord,
  onPrint,
  onUpdatePackage,
  copied,
}: DocumentViewerProps) {
  const [imageError, setImageError] = useState(false);
  const [loadingIdx, setLoadingIdx] = useState(0);
  const [editing, setEditing] = useState<EditingTarget>(null);
  const [draftPertanyaan, setDraftPertanyaan] = useState('');
  const [draftKunci, setDraftKunci] = useState('');
  const [draftPembahasan, setDraftPembahasan] = useState('');
  const [draftOpsi, setDraftOpsi] = useState<{ huruf: string; teks: string }[]>([]);

  useEffect(() => {
    if (!isLoading) {
      setLoadingIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setLoadingIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [isLoading]);

  useEffect(() => {
    setEditing(null);
  }, [paket?.id]);

  const rebuildKisiAndTotal = (
    pkg: GeneratedSoalPackage,
    pg: PilihanGandaItem[],
    isian: IsianSingkatItem[],
    uraian: UraianItem[],
  ): GeneratedSoalPackage => {
    const kisiKisi = [
      ...pg.map((q) => ({
        noUrut: 0,
        nomorSoal: q.nomor,
        tujuanPembelajaran: pkg.input.tujuanPembelajaran,
        materiPokok: pkg.input.materiPokok,
        indikatorSoal: q.indikatorSoal,
        bentukSoal: 'Pilihan Ganda',
        levelKognitif: q.levelKognitif,
        kunciRingkas: q.kunciJawaban,
        bobotSkor: q.skor,
      })),
      ...isian.map((q) => ({
        noUrut: 0,
        nomorSoal: q.nomor,
        tujuanPembelajaran: pkg.input.tujuanPembelajaran,
        materiPokok: pkg.input.materiPokok,
        indikatorSoal: q.indikatorSoal,
        bentukSoal: 'Isian Singkat & Melengkapi',
        levelKognitif: q.levelKognitif,
        kunciRingkas: q.kunciJawaban,
        bobotSkor: q.skor,
      })),
      ...uraian.map((q) => ({
        noUrut: 0,
        nomorSoal: q.nomor,
        tujuanPembelajaran: pkg.input.tujuanPembelajaran,
        materiPokok: pkg.input.materiPokok,
        indikatorSoal: q.indikatorSoal,
        bentukSoal: 'Uraian',
        levelKognitif: q.levelKognitif,
        kunciRingkas: 'Lihat rubrik uraian',
        bobotSkor: q.skorMaksimal,
      })),
    ].map((row, idx) => ({ ...row, noUrut: idx + 1 }));

    const totalSkor = kisiKisi.reduce((acc, r) => acc + r.bobotSkor, 0);
    return {
      ...pkg,
      pilihanGanda: pg,
      isianSingkat: isian,
      uraian,
      kisiKisi,
      totalSkor,
    };
  };

  const startEditPG = (q: PilihanGandaItem) => {
    setEditing({ type: 'pg', nomor: q.nomor });
    setDraftPertanyaan(q.pertanyaan);
    setDraftKunci(q.kunciJawaban);
    setDraftPembahasan(q.pembahasan);
    setDraftOpsi(q.opsi.map((o) => ({ ...o })));
  };

  const startEditIsian = (q: IsianSingkatItem) => {
    setEditing({ type: 'isian', nomor: q.nomor });
    setDraftPertanyaan(q.pertanyaan);
    setDraftKunci(q.kunciJawaban);
    setDraftPembahasan(q.pembahasan);
    setDraftOpsi([]);
  };

  const startEditUraian = (q: UraianItem) => {
    setEditing({ type: 'uraian', nomor: q.nomor });
    setDraftPertanyaan(q.pertanyaan);
    setDraftKunci(q.kunciJawaban);
    setDraftPembahasan(q.pembahasan);
    setDraftOpsi([]);
  };

  const saveEdit = () => {
    if (!paket || !editing) return;
    if (editing.type === 'pg') {
      const nextPG = paket.pilihanGanda.map((q) =>
        q.nomor === editing.nomor
          ? {
              ...q,
              pertanyaan: draftPertanyaan.trim() || q.pertanyaan,
              opsi: draftOpsi.map((o) => ({
                huruf: o.huruf,
                teks: o.teks.trim() || o.teks,
              })),
              kunciJawaban: draftKunci.trim().toUpperCase().slice(0, 1) || q.kunciJawaban,
              pembahasan: draftPembahasan.trim() || q.pembahasan,
            }
          : q,
      );
      onUpdatePackage(rebuildKisiAndTotal(paket, nextPG, paket.isianSingkat, paket.uraian));
    } else if (editing.type === 'isian') {
      const nextIsian = paket.isianSingkat.map((q) =>
        q.nomor === editing.nomor
          ? {
              ...q,
              pertanyaan: draftPertanyaan.trim() || q.pertanyaan,
              kunciJawaban: draftKunci.trim() || q.kunciJawaban,
              pembahasan: draftPembahasan.trim() || q.pembahasan,
            }
          : q,
      );
      onUpdatePackage(rebuildKisiAndTotal(paket, paket.pilihanGanda, nextIsian, paket.uraian));
    } else if (editing.type === 'uraian') {
      const nextUraian = paket.uraian.map((q) =>
        q.nomor === editing.nomor
          ? {
              ...q,
              pertanyaan: draftPertanyaan.trim() || q.pertanyaan,
              kunciJawaban: draftKunci.trim() || q.kunciJawaban,
              pembahasan: draftPembahasan.trim() || q.pembahasan,
            }
          : q,
      );
      onUpdatePackage(rebuildKisiAndTotal(paket, paket.pilihanGanda, paket.isianSingkat, nextUraian));
    }
    setEditing(null);
  };

  const updateStimulusImage = (stimId: string, gambar: QuestionImage | undefined) => {
    if (!paket) return;
    onUpdatePackage(
      {
        ...paket,
        stimulus: paket.stimulus.map((s) =>
          s.id === stimId ? { ...s, gambar } : s,
        ),
      },
      true,
    );
  };

  const updatePGImage = (nomor: number, gambar: QuestionImage | undefined) => {
    if (!paket) return;
    onUpdatePackage(
      {
        ...paket,
        pilihanGanda: paket.pilihanGanda.map((q) =>
          q.nomor === nomor ? { ...q, gambar } : q,
        ),
      },
      true,
    );
  };

  const updateIsianImage = (nomor: number, gambar: QuestionImage | undefined) => {
    if (!paket) return;
    onUpdatePackage(
      {
        ...paket,
        isianSingkat: paket.isianSingkat.map((q) =>
          q.nomor === nomor ? { ...q, gambar } : q,
        ),
      },
      true,
    );
  };

  const updateUraianImage = (nomor: number, gambar: QuestionImage | undefined) => {
    if (!paket) return;
    onUpdatePackage(
      {
        ...paket,
        uraian: paket.uraian.map((q) =>
          q.nomor === nomor ? { ...q, gambar } : q,
        ),
      },
      true,
    );
  };

  if (isLoading) {
    return (
      <div className="bg-white border border-sky-100 rounded-2xl shadow-[0_2px_4px_rgba(15,23,42,0.03),0_12px_32px_-12px_rgba(2,132,199,0.12)] p-8 sm:p-12 min-h-[560px] flex flex-col justify-center items-center text-center">
        <div className="w-12 h-12 rounded-full border-[3px] border-sky-100 border-t-sky-600 border-r-teal-500 animate-spin mb-6" />
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Sedang menyusun paket soal lengkap
        </h2>
        <p className="text-sm text-slate-600 mt-2 max-w-md leading-relaxed">
          {LOADING_MESSAGES[loadingIdx]}
        </p>

        {/* Subtle luminous paper skeleton */}
        <div className="w-full max-w-lg mt-10 space-y-3 text-left opacity-80" aria-hidden="true">
          <div className="h-3.5 bg-sky-100/80 rounded-full w-1/3 mx-auto animate-pulse" />
          <div className="h-2.5 bg-slate-100 rounded-full w-2/3 mx-auto animate-pulse" />
          <div className="h-px bg-sky-100 my-4" />
          <div className="h-20 bg-sky-50/60 border border-sky-100 rounded-xl animate-pulse" />
          <div className="h-3 bg-slate-100 rounded-full w-11/12 animate-pulse" />
          <div className="h-3 bg-slate-100 rounded-full w-3/4 animate-pulse" />
          <div className="h-3 bg-slate-100 rounded-full w-5/6 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!paket) {
    return (
      <div className="bg-white border border-sky-100 rounded-2xl shadow-[0_2px_4px_rgba(15,23,42,0.03),0_14px_36px_-12px_rgba(2,132,199,0.14)] overflow-hidden print-hidden">
        <div className="relative h-72 sm:h-[340px] bg-sky-50 overflow-hidden">
          {!imageError ? (
            <img
              src={EMPTY_STATE_IMAGE}
              alt="Meja kerja guru SD yang cerah dengan lembar soal rapi, buku biru muda, penggaris, dan tempat pensil"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="w-full h-full object-cover object-right"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-sky-100 via-white to-teal-50 flex items-center justify-center">
              <FileText className="h-14 w-14 text-sky-500/40" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/88 to-white/10 flex items-center">
            <div className="max-w-lg px-6 sm:px-9">
              <p className="text-xs font-semibold text-sky-700 mb-2.5">
                Kurikulum Merdeka · SD Kelas 1–6
              </p>
              <h2
                className="text-2xl sm:text-[30px] font-extrabold leading-[1.2] tracking-tight text-slate-900"
                style={{ textWrap: 'balance' }}
              >
                Naskah soal, kisi-kisi, dan pembahasan siap cetak dalam satu klik.
              </h2>
              <p className="text-sm text-slate-600 mt-3.5 leading-relaxed max-w-md">
                Lengkapi tujuan pembelajaran, materi pokok, dan indikator di panel kiri atau muat contoh cepat untuk langsung melihat hasilnya.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-teal-700">
                <span>Dukung Gambar Soal</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>Ekspor Word (.doc)</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>Siap Cetak F4</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-9 grid grid-cols-1 md:grid-cols-3 gap-7 border-t border-sky-100 bg-gradient-to-b from-white to-sky-50/35">
          <div>
            <p className="text-xs font-mono font-semibold tabular-nums text-sky-600 mb-2">
              01
            </p>
            <h3 className="text-sm font-bold text-slate-900">
              Stimulus &amp; Naskah Soal
            </h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Bacaan kontekstual atau tabel data, Pilihan Ganda (3 opsi kelas 1–2, 4 opsi kelas 3–6), Isian Singkat &amp; Melengkapi, dan Uraian.
            </p>
          </div>
          <div>
            <p className="text-xs font-mono font-semibold tabular-nums text-teal-600 mb-2">
              02
            </p>
            <h3 className="text-sm font-bold text-slate-900">
              Kisi-Kisi Terstruktur
            </h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Pemetaan otomatis setiap nomor soal ke indikator soal operasional, level kognitif C1–C6, kunci ringkas, dan bobot skor.
            </p>
          </div>
          <div>
            <p className="text-xs font-mono font-semibold tabular-nums text-sky-600 mb-2">
              03
            </p>
            <h3 className="text-sm font-bold text-slate-900">
              Kunci, Rubrik &amp; Ekspor
            </h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Dilengkapi pembahasan jelas, pedoman penskoran uraian, penyuntingan butir langsung, unduhan Word (.doc), dan cetak F4.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const showNaskah = activeTab === 'naskah' || activeTab === 'lengkap';
  const showKisi = activeTab === 'kisi-kisi' || activeTab === 'lengkap';
  const showKunci = activeTab === 'kunci' || activeTab === 'lengkap';
  const totalButir =
    paket.pilihanGanda.length +
    paket.isianSingkat.length +
    paket.uraian.length;

  return (
    <div className="space-y-4">
      {/* Toolbar (hidden on print) */}
      <div className="bg-white border border-sky-100 rounded-2xl shadow-[0_2px_4px_rgba(15,23,42,0.03),0_10px_28px_-12px_rgba(2,132,199,0.12)] p-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3 print-hidden">
        <div
          className="flex items-center gap-1 p-1 bg-sky-50/90 border border-sky-100 rounded-xl overflow-x-auto"
          role="tablist"
          aria-label="Bagian Dokumen"
        >
          {(
            [
              { id: 'naskah', label: 'Naskah Soal' },
              { id: 'kisi-kisi', label: 'Kisi-Kisi' },
              { id: 'kunci', label: 'Kunci & Pembahasan' },
              { id: 'lengkap', label: 'Paket Lengkap' },
            ] as { id: ActiveDocumentTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-sky-700 hover:bg-white/80'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCopyText}
            className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl border border-sky-200/80 bg-white hover:bg-sky-50 hover:border-sky-300 text-xs font-semibold text-slate-700 hover:text-sky-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-600" />
                Tersalin
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-sky-600" />
                Salin
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onDownloadWord}
            className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl border border-sky-200/80 bg-white hover:bg-sky-50 hover:border-sky-300 text-xs font-semibold text-slate-700 hover:text-sky-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-sky-600" />
            Word (.doc)
          </button>
          <button
            type="button"
            onClick={onRegenerate}
            className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl border border-sky-200/80 bg-white hover:bg-sky-50 hover:border-sky-300 text-xs font-semibold text-slate-700 hover:text-sky-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-teal-600" />
            Buat Ulang
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="h-9 inline-flex items-center gap-1.5 px-4 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 text-xs font-bold text-white shadow-[0_4px_12px_-3px_rgba(2,132,199,0.45)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {/* Ringkasan teks biasa tanpa pill */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1.5 text-xs text-slate-500 print-hidden">
        <span className="font-semibold text-sky-900">{paket.input.mataPelajaran}</span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          Kelas {paket.input.kelas} ({paket.faseKurikulum})
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          Semester {paket.input.semester} ({paket.input.semester === 1 ? 'Ganjil' : 'Genap'})
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span className="tabular-nums font-medium text-slate-700">{totalButir} butir soal</span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span className="tabular-nums font-medium text-teal-700">Skor maks {paket.totalSkor}</span>
      </div>

      {/* Lembar Kertas Dokumen Siap Cetak */}
      <article className="bg-white border border-sky-100 rounded-2xl shadow-[0_2px_6px_rgba(15,23,42,0.04),0_18px_44px_-14px_rgba(14,116,144,0.14)] p-6 sm:p-10 print-surface font-serif leading-[1.5] text-slate-900">
        {/* BAGIAN 1: NASKAH SOAL */}
        {showNaskah && (
          <section>
            {/* KOP Naskah Resmi sesuai format surat pemerintah & sekolah */}
            <header>
              <div
                className={
                  paket.input.logoPemerintah || paket.input.logoSekolah
                    ? 'grid grid-cols-[64px_1fr_64px] sm:grid-cols-[80px_1fr_80px] items-center gap-3 sm:gap-4 pb-2'
                    : 'text-center pb-2'
                }
              >
                {(paket.input.logoPemerintah || paket.input.logoSekolah) && (
                  <div className="flex items-center justify-center">
                    {paket.input.logoPemerintah && (
                      <img
                        src={paket.input.logoPemerintah}
                        alt="Logo Pemerintah"
                        className="h-16 w-16 sm:h-[74px] sm:w-[74px] object-contain"
                      />
                    )}
                  </div>
                )}

                <div className="text-center min-w-0 font-serif text-slate-900">
                  {paket.input.namaInstansi && (
                    <p className="text-[13px] sm:text-[15px] font-bold uppercase tracking-[0.01em] leading-snug">
                      {paket.input.namaInstansi}
                    </p>
                  )}
                  {paket.input.namaDinas && (
                    <p className="text-[13px] sm:text-[15px] font-bold uppercase tracking-[0.01em] leading-snug">
                      {paket.input.namaDinas}
                    </p>
                  )}
                  {paket.input.namaSekolah && (
                    <p className="text-[15px] sm:text-[18px] font-bold uppercase tracking-[0.02em] leading-snug">
                      {paket.input.namaSekolah}
                    </p>
                  )}
                  {paket.input.alamatSekolah && (
                    <p className="text-[11px] sm:text-[12.5px] text-slate-900 leading-snug mt-0.5">
                      {formatAlamatKop(paket.input.alamatSekolah)}
                    </p>
                  )}
                </div>

                {(paket.input.logoPemerintah || paket.input.logoSekolah) && (
                  <div className="flex items-center justify-center">
                    {paket.input.logoSekolah && (
                      <img
                        src={paket.input.logoSekolah}
                        alt="Logo Sekolah"
                        className="h-16 w-16 sm:h-[74px] sm:w-[74px] object-contain"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Garis ganda khas kop dinas (tebal di atas, tipis di bawah) */}
              <div className="border-t-[2.5px] border-b border-slate-900 h-[5px]" />

              {/* Judul Asesmen & Tahun Pelajaran */}
              <div className="text-center font-serif text-slate-900 mt-4 mb-3">
                <h2 className="text-[14px] sm:text-[15.5px] font-bold uppercase tracking-[0.01em] leading-snug">
                  {formatKopJudulAsesmen(paket.input.jenisAsesmen, paket.input.semester)}
                </h2>
                <p className="text-[13px] sm:text-[14.5px] font-bold uppercase tracking-[0.01em] leading-snug mt-0.5">
                  TAHUN PELAJARAN {paket.input.tahunAjaran}
                </p>
              </div>
            </header>

            {/* Identitas Ujian & Siswa (2 kolom sesuai format KOP) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-2 py-2.5 font-serif text-[13px] sm:text-[14px] leading-[1.5] text-slate-900">
              <div className="space-y-2">
                <div className="grid grid-cols-[118px_14px_1fr] items-baseline leading-[1.5]">
                  <span>Mata Pelajaran</span>
                  <span>:</span>
                  <span>{paket.input.mataPelajaran}</span>
                </div>
                <div className="grid grid-cols-[118px_14px_1fr] items-baseline leading-[1.5]">
                  <span>Kelas</span>
                  <span>:</span>
                  <span>{formatKelasTerbilang(paket.input.kelas)}</span>
                </div>
                <div className="grid grid-cols-[118px_14px_1fr] items-baseline leading-[1.5]">
                  <span>Alokasi Waktu</span>
                  <span>:</span>
                  <span>{paket.input.alokasiWaktu}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-[64px_14px_1fr] items-baseline leading-[1.5]">
                  <span>Nama</span>
                  <span>:</span>
                  <span className="border-b border-slate-800 h-5">&nbsp;</span>
                </div>
                <div className="grid grid-cols-[64px_14px_1fr] items-baseline leading-[1.5]">
                  <span>NISN</span>
                  <span>:</span>
                  <span className="border-b border-slate-800 h-5">&nbsp;</span>
                </div>
              </div>
            </div>

            {/* Garis ganda penutup identitas */}
            <div className="mt-3 border-t-[2.5px] border-b border-slate-900 h-[5px]" />

            {/* Petunjuk Umum */}
            <div className="mt-5 pb-3 font-serif text-slate-900">
              <p className="text-[13.5px] sm:text-[14px] font-bold mb-1">
                Petunjuk Umum:
              </p>
              <ol className="list-decimal list-outside pl-5 space-y-0.5 text-[13px] sm:text-[14px] leading-[1.5]">
                {paket.petunjukUmum.map((p, idx) => (
                  <li key={idx} className="pl-1">
                    {p}
                  </li>
                ))}
              </ol>
            </div>

            {/* Stimulus */}
            {paket.stimulus.length > 0 && (
              <div className="mt-6 space-y-4">
                {paket.stimulus.map((stim, idx) => (
                  <div
                    key={stim.id}
                    className="group p-4 sm:p-5 bg-sky-50/55 print:bg-slate-50 border border-sky-200/80 print:border-slate-300 rounded-xl print-avoid-break"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b border-sky-200/70 print:border-slate-200 font-sans">
                      <h3 className="text-sm font-bold text-slate-900">
                        Stimulus {idx + 1} ({stim.id}): {stim.judul}
                      </h3>
                      <div className="flex items-center gap-2">
                        <ImageAttachButton
                          hasImage={Boolean(stim.gambar)}
                          onAttach={(img) => updateStimulusImage(stim.id, img)}
                        />
                        <span className="text-xs text-slate-500">{stim.jenis}</span>
                      </div>
                    </div>

                    {stim.gambar?.position === 'atas' && (
                      <QuestionImageFigure
                        image={stim.gambar}
                        onUpdate={(img) => updateStimulusImage(stim.id, img)}
                        onRemove={() => updateStimulusImage(stim.id, undefined)}
                      />
                    )}

                    <div
                      className={
                        stim.gambar?.position === 'samping'
                          ? 'flex flex-col sm:flex-row print:flex-row sm:items-start gap-4'
                          : ''
                      }
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] leading-[1.5] text-slate-800 whitespace-pre-line max-w-[72ch]">
                          {stim.isi}
                        </p>
                      </div>
                      {stim.gambar?.position === 'samping' && (
                        <QuestionImageFigure
                          image={stim.gambar}
                          onUpdate={(img) => updateStimulusImage(stim.id, img)}
                          onRemove={() => updateStimulusImage(stim.id, undefined)}
                        />
                      )}
                    </div>

                    {stim.gambar?.position === 'bawah' && (
                      <QuestionImageFigure
                        image={stim.gambar}
                        onUpdate={(img) => updateStimulusImage(stim.id, img)}
                        onRemove={() => updateStimulusImage(stim.id, undefined)}
                      />
                    )}

                    {stim.tabelData && stim.tabelData.headers.length > 0 && (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full border border-slate-400 font-sans text-xs sm:text-sm">
                          <thead>
                            <tr className="bg-slate-200/70">
                              {stim.tabelData.headers.map((h, i) => (
                                <th
                                  key={i}
                                  className="border border-slate-400 px-3 py-2 text-left font-semibold text-slate-900"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {stim.tabelData.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="bg-white">
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className="border border-slate-400 px-3 py-1.5 text-slate-800 tabular-nums"
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {stim.catatanSumber && (
                      <p className="mt-3 font-sans text-[11px] italic text-slate-500">
                        {stim.catatanSumber}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* I. Pilihan Ganda */}
            {paket.pilihanGanda.length > 0 && (
              <div className="mt-7">
                <h3 className="font-sans text-sm font-bold text-slate-900 pb-1.5 border-b border-slate-300 mb-4">
                  I. Pilihan Ganda
                </h3>
                <p className="font-sans text-xs text-slate-600 mb-4">
                  Berilah tanda silang (X) pada huruf jawaban yang paling benar!
                </p>
                <div className="space-y-5">
                  {paket.pilihanGanda.map((q) => {
                    const isEditingThis =
                      editing?.type === 'pg' && editing.nomor === q.nomor;
                    return (
                      <div key={q.nomor} className="print-avoid-break group">
                        {isEditingThis ? (
                          <div className="font-sans p-4 bg-sky-50/60 border border-sky-300 rounded-xl space-y-3 print-hidden">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-sky-800">
                                Sunting Soal No. {q.nomor}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditing(null)}
                                className="text-slate-500 hover:text-slate-800 cursor-pointer"
                                aria-label="Batal sunting"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={draftPertanyaan}
                              onChange={(e) => setDraftPertanyaan(e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                            />
                            <div className="space-y-2">
                              {draftOpsi.map((opt, idx) => (
                                <div key={opt.huruf} className="flex items-center gap-2">
                                  <span className="text-xs font-semibold w-5">
                                    {opt.huruf}.
                                  </span>
                                  <input
                                    type="text"
                                    value={opt.teks}
                                    onChange={(e) => {
                                      const copy = [...draftOpsi];
                                      copy[idx] = { ...copy[idx], teks: e.target.value };
                                      setDraftOpsi(copy);
                                    }}
                                    className="flex-1 h-8 px-2.5 text-xs border border-slate-300 rounded bg-white"
                                  />
                                </div>
                              ))}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                              <div>
                                <label className="block text-[11px] text-slate-600 mb-1">
                                  Kunci
                                </label>
                                <select
                                  value={draftKunci}
                                  onChange={(e) => setDraftKunci(e.target.value)}
                                  className="w-full h-8 px-2 text-xs border border-slate-300 rounded bg-white"
                                >
                                  {draftOpsi.map((opt) => (
                                    <option key={opt.huruf} value={opt.huruf}>
                                      {opt.huruf}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className="sm:col-span-3">
                                <label className="block text-[11px] text-slate-600 mb-1">
                                  Pembahasan
                                </label>
                                <input
                                  type="text"
                                  value={draftPembahasan}
                                  onChange={(e) => setDraftPembahasan(e.target.value)}
                                  className="w-full h-8 px-2.5 text-xs border border-slate-300 rounded bg-white"
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditing(null)}
                                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-md cursor-pointer"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={saveEdit}
                                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg cursor-pointer"
                              >
                                Simpan Perubahan
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start gap-3">
                            <span className="font-mono font-semibold text-sm tabular-nums text-slate-900 w-6 shrink-0 pt-0.5">
                              {q.nomor}.
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  {q.gambar?.position === 'atas' && (
                                    <QuestionImageFigure
                                      image={q.gambar}
                                      onUpdate={(img) => updatePGImage(q.nomor, img)}
                                      onRemove={() => updatePGImage(q.nomor, undefined)}
                                    />
                                  )}

                                  <div
                                    className={
                                      q.gambar?.position === 'samping'
                                        ? 'flex flex-col sm:flex-row print:flex-row sm:items-start gap-4'
                                        : ''
                                    }
                                  >
                                    <div className="flex-1 min-w-0">
                                      <p className="text-[15px] leading-[1.5] text-slate-900">
                                        {q.stimulusId && (
                                          <span className="font-sans text-xs italic text-slate-500 mr-1.5">
                                            (Perhatikan {q.stimulusId})
                                          </span>
                                        )}
                                        {q.pertanyaan}
                                      </p>

                                      {q.gambar?.position === 'bawah' && (
                                        <QuestionImageFigure
                                          image={q.gambar}
                                          onUpdate={(img) => updatePGImage(q.nomor, img)}
                                          onRemove={() => updatePGImage(q.nomor, undefined)}
                                        />
                                      )}

                                      <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-[14.5px] text-slate-800">
                                        {q.opsi.map((opt) => (
                                          <li key={opt.huruf} className="flex items-baseline gap-2">
                                            <span className="font-sans text-xs font-semibold text-slate-700 w-4 shrink-0">
                                              {opt.huruf}.
                                            </span>
                                            <span>{opt.teks}</span>
                                          </li>
                                        ))}
                                      </ul>
                                    </div>

                                    {q.gambar?.position === 'samping' && (
                                      <QuestionImageFigure
                                        image={q.gambar}
                                        onUpdate={(img) => updatePGImage(q.nomor, img)}
                                        onRemove={() => updatePGImage(q.nomor, undefined)}
                                      />
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-0.5 shrink-0 print-hidden">
                                  <ImageAttachButton
                                    hasImage={Boolean(q.gambar)}
                                    onAttach={(img) => updatePGImage(q.nomor, img)}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => startEditPG(q)}
                                    className="opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-1 text-[11px] font-sans font-medium text-slate-500 hover:text-sky-700 px-2 py-1 rounded-md hover:bg-sky-50 transition-opacity shrink-0 cursor-pointer"
                                    title="Sunting soal"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    Sunting
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* II. Isian Singkat & Melengkapi */}
            {paket.isianSingkat.length > 0 && (
              <div className="mt-8">
                <h3 className="font-sans text-sm font-bold text-slate-900 pb-1.5 border-b border-slate-300 mb-4">
                  II. Isian Singkat &amp; Melengkapi
                </h3>
                <p className="font-sans text-xs text-slate-600 mb-4">
                  Lengkapilah titik-titik di bawah ini dengan jawaban yang singkat dan tepat!
                </p>
                <div className="space-y-4">
                  {paket.isianSingkat.map((q) => {
                    const isEditingThis =
                      editing?.type === 'isian' && editing.nomor === q.nomor;
                    return (
                      <div key={q.nomor} className="print-avoid-break group">
                        {isEditingThis ? (
                          <div className="font-sans p-4 bg-sky-50/60 border border-sky-300 rounded-xl space-y-3 print-hidden">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-sky-800">
                                Sunting Isian No. {q.nomor}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditing(null)}
                                className="text-slate-500 hover:text-slate-800 cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={draftPertanyaan}
                              onChange={(e) => setDraftPertanyaan(e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[11px] text-slate-600 mb-1">
                                  Kunci Jawaban
                                </label>
                                <input
                                  type="text"
                                  value={draftKunci}
                                  onChange={(e) => setDraftKunci(e.target.value)}
                                  className="w-full h-8 px-2.5 text-xs border border-slate-300 rounded bg-white"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-600 mb-1">
                                  Pembahasan
                                </label>
                                <input
                                  type="text"
                                  value={draftPembahasan}
                                  onChange={(e) => setDraftPembahasan(e.target.value)}
                                  className="w-full h-8 px-2.5 text-xs border border-slate-300 rounded bg-white"
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditing(null)}
                                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-md cursor-pointer"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={saveEdit}
                                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg cursor-pointer"
                              >
                                Simpan Perubahan
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start gap-3">
                            <span className="font-mono font-semibold text-sm tabular-nums text-slate-900 w-6 shrink-0 pt-0.5">
                              {q.nomor}.
                            </span>
                            <div className="flex-1 flex items-start justify-between gap-2 min-w-0">
                              <div className="flex-1 min-w-0">
                                {q.gambar?.position === 'atas' && (
                                  <QuestionImageFigure
                                    image={q.gambar}
                                    onUpdate={(img) => updateIsianImage(q.nomor, img)}
                                    onRemove={() => updateIsianImage(q.nomor, undefined)}
                                  />
                                )}
                                <div
                                  className={
                                    q.gambar?.position === 'samping'
                                      ? 'flex flex-col sm:flex-row print:flex-row sm:items-start gap-4'
                                      : ''
                                  }
                                >
                                  <p className="flex-1 min-w-0 text-[15px] leading-[1.5] text-slate-900">
                                    {q.stimulusId && (
                                      <span className="font-sans text-xs italic text-slate-500 mr-1.5">
                                        (Perhatikan {q.stimulusId})
                                      </span>
                                    )}
                                    {q.pertanyaan}
                                  </p>
                                  {q.gambar?.position === 'samping' && (
                                    <QuestionImageFigure
                                      image={q.gambar}
                                      onUpdate={(img) => updateIsianImage(q.nomor, img)}
                                      onRemove={() => updateIsianImage(q.nomor, undefined)}
                                    />
                                  )}
                                </div>
                                {q.gambar?.position === 'bawah' && (
                                  <QuestionImageFigure
                                    image={q.gambar}
                                    onUpdate={(img) => updateIsianImage(q.nomor, img)}
                                    onRemove={() => updateIsianImage(q.nomor, undefined)}
                                  />
                                )}
                              </div>

                              <div className="flex items-center gap-0.5 shrink-0 print-hidden">
                                <ImageAttachButton
                                  hasImage={Boolean(q.gambar)}
                                  onAttach={(img) => updateIsianImage(q.nomor, img)}
                                />
                                <button
                                  type="button"
                                  onClick={() => startEditIsian(q)}
                                  className="opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-1 text-[11px] font-sans font-medium text-slate-500 hover:text-sky-700 px-2 py-1 rounded-md hover:bg-sky-50 transition-opacity shrink-0 cursor-pointer"
                                  title="Sunting soal"
                                >
                                  <Pencil className="h-3 w-3" />
                                  Sunting
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* III. Uraian */}
            {paket.uraian.length > 0 && (
              <div className="mt-8">
                <h3 className="font-sans text-sm font-bold text-slate-900 pb-1.5 border-b border-slate-300 mb-4">
                  III. Uraian
                </h3>
                <p className="font-sans text-xs text-slate-600 mb-4">
                  Jawablah pertanyaan berikut dengan jelas, lengkap, dan disertai alasan atau langkah penyelesaian!
                </p>
                <div className="space-y-6">
                  {paket.uraian.map((q) => {
                    const isEditingThis =
                      editing?.type === 'uraian' && editing.nomor === q.nomor;
                    return (
                      <div key={q.nomor} className="print-avoid-break group">
                        {isEditingThis ? (
                          <div className="font-sans p-4 bg-sky-50/60 border border-sky-300 rounded-xl space-y-3 print-hidden">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-sky-800">
                                Sunting Uraian No. {q.nomor}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditing(null)}
                                className="text-slate-500 hover:text-slate-800 cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              value={draftPertanyaan}
                              onChange={(e) => setDraftPertanyaan(e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                            />
                            <div>
                              <label className="block text-[11px] text-slate-600 mb-1">
                                Contoh Jawaban
                              </label>
                              <textarea
                                rows={2}
                                value={draftKunci}
                                onChange={(e) => setDraftKunci(e.target.value)}
                                className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-600 mb-1">
                                Pembahasan
                              </label>
                              <textarea
                                rows={2}
                                value={draftPembahasan}
                                onChange={(e) => setDraftPembahasan(e.target.value)}
                                className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white"
                              />
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditing(null)}
                                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-md cursor-pointer"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={saveEdit}
                                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg cursor-pointer"
                              >
                                Simpan Perubahan
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start gap-3">
                            <span className="font-mono font-semibold text-sm tabular-nums text-slate-900 w-6 shrink-0 pt-0.5">
                              {q.nomor}.
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  {q.gambar?.position === 'atas' && (
                                    <QuestionImageFigure
                                      image={q.gambar}
                                      onUpdate={(img) => updateUraianImage(q.nomor, img)}
                                      onRemove={() => updateUraianImage(q.nomor, undefined)}
                                    />
                                  )}
                                  <div
                                    className={
                                      q.gambar?.position === 'samping'
                                        ? 'flex flex-col sm:flex-row print:flex-row sm:items-start gap-4'
                                        : ''
                                    }
                                  >
                                    <div className="flex-1 min-w-0">
                                      <p className="text-[15px] leading-[1.5] text-slate-900">
                                        {q.stimulusId && (
                                          <span className="font-sans text-xs italic text-slate-500 mr-1.5">
                                            (Perhatikan {q.stimulusId})
                                          </span>
                                        )}
                                        {q.pertanyaan}
                                      </p>
                                      {q.gambar?.position === 'bawah' && (
                                        <QuestionImageFigure
                                          image={q.gambar}
                                          onUpdate={(img) => updateUraianImage(q.nomor, img)}
                                          onRemove={() => updateUraianImage(q.nomor, undefined)}
                                        />
                                      )}
                                      <div className="mt-4 space-y-5" aria-hidden="true">
                                        <div className="border-b border-dotted border-slate-400 h-2" />
                                        <div className="border-b border-dotted border-slate-400 h-2" />
                                        <div className="border-b border-dotted border-slate-400 h-2" />
                                      </div>
                                    </div>
                                    {q.gambar?.position === 'samping' && (
                                      <QuestionImageFigure
                                        image={q.gambar}
                                        onUpdate={(img) => updateUraianImage(q.nomor, img)}
                                        onRemove={() => updateUraianImage(q.nomor, undefined)}
                                      />
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-0.5 shrink-0 print-hidden">
                                  <ImageAttachButton
                                    hasImage={Boolean(q.gambar)}
                                    onAttach={(img) => updateUraianImage(q.nomor, img)}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => startEditUraian(q)}
                                    className="opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 inline-flex items-center gap-1 text-[11px] font-sans font-medium text-slate-500 hover:text-sky-700 px-2 py-1 rounded-md hover:bg-sky-50 transition-opacity shrink-0 cursor-pointer"
                                    title="Sunting soal"
                                  >
                                    <Pencil className="h-3 w-3" />
                                    Sunting
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}

        {/* BAGIAN 2: KISI-KISI SOAL */}
        {showKisi && (
          <section
            className={`font-sans ${showNaskah ? 'mt-12 pt-8 border-t-2 border-slate-200 print-page-break print:mt-0 print:pt-0 print:border-t-0' : ''}`}
          >
            <header className="pb-4 border-b-2 border-slate-900 mb-4">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Kisi-Kisi Penulisan Soal
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                {paket.input.mataPelajaran} · Kelas {paket.input.kelas} ({paket.faseKurikulum}) · Semester {paket.input.semester} · {paket.input.tahunAjaran}
              </p>
            </header>

            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-sky-50/60 print:bg-slate-50 border border-sky-200/80 print:border-slate-200 rounded-xl p-4 mb-5">
              {paket.input.capaianPembelajaran && (
                <div className="md:col-span-2 pb-3 border-b border-sky-200/60 print:border-slate-200">
                  <dt className="font-semibold text-slate-900">Capaian Pembelajaran (CP)</dt>
                  <dd className="text-slate-700 mt-0.5 leading-[1.5]">
                    {paket.input.capaianPembelajaran}
                  </dd>
                </div>
              )}
              <div>
                <dt className="font-semibold text-slate-900">Tujuan Pembelajaran (TP)</dt>
                <dd className="text-slate-700 mt-0.5 leading-[1.5]">
                  {paket.input.tujuanPembelajaran}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900">Materi Pokok / Konteks</dt>
                <dd className="text-slate-700 mt-0.5 leading-[1.5]">
                  {paket.input.materiPokok}
                </dd>
              </div>
            </dl>

            <div className="overflow-x-auto">
              <table className="w-full border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-sky-50 print:bg-slate-100 text-slate-900">
                    <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold w-10">
                      No
                    </th>
                    <th className="border border-slate-300 px-3 py-2 text-left font-semibold w-32">
                      Bentuk Soal
                    </th>
                    <th className="border border-slate-300 px-3 py-2 text-left font-semibold">
                      Indikator Soal
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold w-28">
                      Level Kognitif
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold w-16">
                      No. Soal
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-left font-semibold w-28">
                      Kunci / Skor
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paket.kisiKisi.map((row) => (
                    <tr key={row.nomorSoal} className="hover:bg-slate-50/70">
                      <td className="border border-slate-300 px-2.5 py-2 text-center tabular-nums font-mono text-slate-600">
                        {row.noUrut}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-slate-800">
                        {row.bentukSoal}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-slate-700 leading-[1.5]">
                        {row.indikatorSoal}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center text-slate-800">
                        {row.levelKognitif}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center tabular-nums font-mono font-semibold text-slate-900">
                        {row.nomorSoal}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-slate-700">
                        <span className="font-medium text-slate-900">{row.kunciRingkas}</span>
                        <span className="text-slate-500 tabular-nums"> ({row.bobotSkor} poin)</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 font-semibold text-slate-900">
                    <td
                      colSpan={5}
                      className="border border-slate-300 px-3 py-2 text-right"
                    >
                      Total Skor Maksimal
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 tabular-nums font-mono">
                      {paket.totalSkor} poin
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="text-[11px] text-slate-500 mt-3">
              Rumus nilai akhir: Nilai = (Skor Perolehan ÷ {paket.totalSkor}) × 100.
            </p>
          </section>
        )}

        {/* BAGIAN 3: KUNCI JAWABAN & PEMBAHASAN */}
        {showKunci && (
          <section
            className={`font-sans ${showNaskah || showKisi ? 'mt-12 pt-8 border-t-2 border-slate-200 print-page-break print:mt-0 print:pt-0 print:border-t-0' : ''}`}
          >
            <header className="pb-4 border-b-2 border-slate-900 mb-5">
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Kunci Jawaban, Rubrik &amp; Pembahasan
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Pegangan guru untuk koreksi cepat dan tindak lanjut pembelajaran · {paket.input.mataPelajaran} Kelas {paket.input.kelas}
              </p>
            </header>

            {/* Rekap Kunci Cepat PG */}
            {paket.pilihanGanda.length > 0 && (
              <div className="mb-6 print-avoid-break">
                <h3 className="text-xs font-bold text-slate-900 mb-2">
                  Rekap Cepat Kunci Pilihan Ganda
                </h3>
                <div className="grid grid-cols-5 sm:grid-cols-10 border-t border-l border-slate-300 text-xs">
                  {paket.pilihanGanda.map((q) => (
                    <div
                      key={q.nomor}
                      className="border-r border-b border-slate-300 py-1.5 px-2 text-center bg-slate-50/70"
                    >
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {q.nomor}.{' '}
                      </span>
                      <span className="font-bold text-sky-700 print:text-black">
                        {q.kunciJawaban}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Pembahasan PG */}
            {paket.pilihanGanda.length > 0 && (
              <div className="mb-7">
                <h3 className="text-sm font-bold text-slate-900 pb-1.5 border-b border-slate-300 mb-3">
                  Pembahasan I. Pilihan Ganda
                </h3>
                <div className="divide-y divide-slate-200">
                  {paket.pilihanGanda.map((q) => (
                    <div key={q.nomor} className="py-3 print-avoid-break">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <p className="font-semibold text-slate-900">
                          <span className="font-mono tabular-nums mr-1.5">
                            No. {q.nomor}
                          </span>
                          · Kunci: <span className="text-sky-700 print:text-black">{q.kunciJawaban}</span>
                        </p>
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          {q.levelKognitif} · {q.skor} poin
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 mt-1.5 leading-[1.5]">
                        {q.pembahasan}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Pembahasan Isian */}
            {paket.isianSingkat.length > 0 && (
              <div className="mb-7">
                <h3 className="text-sm font-bold text-slate-900 pb-1.5 border-b border-slate-300 mb-3">
                  Kunci &amp; Pembahasan II. Isian Singkat &amp; Melengkapi
                </h3>
                <div className="divide-y divide-slate-200">
                  {paket.isianSingkat.map((q) => (
                    <div key={q.nomor} className="py-3 print-avoid-break">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <p className="font-semibold text-slate-900">
                          <span className="font-mono tabular-nums mr-1.5">
                            No. {q.nomor}
                          </span>
                          · Kunci: <span className="text-sky-700 print:text-black">{q.kunciJawaban}</span>
                        </p>
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          {q.levelKognitif} · {q.skor} poin
                        </span>
                      </div>
                      {q.alternatifJawaban && (
                        <p className="text-[11px] italic text-slate-500 mt-0.5">
                          Alternatif jawaban yang diterima: {q.alternatifJawaban}
                        </p>
                      )}
                      <p className="text-xs text-slate-700 mt-1.5 leading-[1.5]">
                        {q.pembahasan}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rubrik & Pembahasan Uraian */}
            {paket.uraian.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-bold text-slate-900 pb-1.5 border-b border-slate-300 mb-3">
                  Pedoman Penskoran &amp; Pembahasan III. Uraian
                </h3>
                <div className="space-y-5">
                  {paket.uraian.map((q) => (
                    <div
                      key={q.nomor}
                      className="p-4 bg-sky-50/50 print:bg-slate-50 border border-sky-200/80 print:border-slate-200 rounded-xl print-avoid-break"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs pb-2 border-b border-sky-200/70 print:border-slate-200">
                        <span className="font-bold text-slate-900 font-mono tabular-nums">
                          No. {q.nomor} (Uraian)
                        </span>
                        <span className="text-[11px] text-slate-600 tabular-nums">
                          {q.levelKognitif} · Skor Maksimal {q.skorMaksimal} poin
                        </span>
                      </div>
                      <p className="text-xs text-slate-800 mt-2.5 leading-[1.5]">
                        <strong className="font-semibold">Contoh Jawaban:</strong>{' '}
                        {q.kunciJawaban}
                      </p>
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full border border-slate-300 text-xs bg-white">
                          <thead>
                            <tr className="bg-sky-50 print:bg-slate-100">
                              <th className="border border-slate-300 px-2.5 py-1.5 text-left font-semibold text-slate-800">
                                Kriteria Penskoran
                              </th>
                              <th className="border border-slate-300 px-2.5 py-1.5 text-center font-semibold text-slate-800 w-20">
                                Skor
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {q.rubrikPenskoran.map((r, rIdx) => (
                              <tr key={rIdx}>
                                <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">
                                  {r.kriteria}
                                </td>
                                <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono tabular-nums font-medium text-slate-900">
                                  {r.skor}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="text-xs text-slate-700 mt-3 leading-[1.5]">
                        <strong className="font-semibold">Pembahasan:</strong>{' '}
                        {q.pembahasan}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Catatan Guru & Tanda Tangan */}
            {paket.catatanGuru && (
              <div className="p-4 border border-sky-200/80 print:border-slate-200 rounded-xl bg-sky-50/50 print:bg-slate-50/70 text-xs text-slate-700 leading-[1.5] print-avoid-break">
                <strong className="font-semibold text-slate-900">
                  Catatan Pelaksanaan Guru:
                </strong>{' '}
                {paket.catatanGuru}
              </div>
            )}

            {(paket.input.namaGuru || paket.input.namaSekolah) && (
              <div className="mt-10 flex justify-end print-avoid-break">
                <div className="w-60 text-center text-xs text-slate-800">
                  <p>Guru Kelas / Penyusun,</p>
                  <div className="h-16" />
                  <p className="font-semibold underline">
                    {paket.input.namaGuru || '__________________________'}
                  </p>
                </div>
              </div>
            )}
          </section>
        )}
      </article>
    </div>
  );
}
