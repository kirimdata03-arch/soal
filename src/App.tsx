import { useEffect, useRef, useState } from 'react';
import { DocumentViewer } from './components/DocumentViewer';
import { HistoryDrawer } from './components/HistoryDrawer';
import { SoalForm } from './components/SoalForm';
import { DEFAULT_SOAL_INPUT } from './data/curriculum';
import type {
  ActiveDocumentTab,
  FormGambarItem,
  GeneratedSoalPackage,
  QuestionImage,
  SoalRequestInput,
  TargetBagianGambar,
} from './types/soal';
import {
  deletePackageFromHistory,
  downloadAsWordDoc,
  formatPackageAsText,
  loadHistory,
  savePackageToHistory,
} from './utils/exporters';
import {
  extractDataUrlParts,
  loadKopSettings,
  saveKopSettings,
} from './utils/imageHelper';

export default function App() {
  const [formInput, setFormInput] = useState<SoalRequestInput>(DEFAULT_SOAL_INPUT);
  const [currentPackage, setCurrentPackage] =
    useState<GeneratedSoalPackage | null>(null);
  const [history, setHistory] = useState<GeneratedSoalPackage[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveDocumentTab>('naskah');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const formRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setHistory(loadHistory());
    const savedKop = loadKopSettings();
    if (Object.keys(savedKop).length > 0) {
      setFormInput((prev) => ({
        ...prev,
        namaInstansi: savedKop.namaInstansi ?? prev.namaInstansi,
        namaDinas: savedKop.namaDinas ?? prev.namaDinas,
        namaSekolah: savedKop.namaSekolah || prev.namaSekolah,
        alamatSekolah: savedKop.alamatSekolah ?? prev.alamatSekolah,
        logoPemerintah: savedKop.logoPemerintah ?? prev.logoPemerintah,
        logoSekolah: savedKop.logoSekolah ?? prev.logoSekolah,
        namaGuru: savedKop.namaGuru ?? prev.namaGuru,
        tahunAjaran: savedKop.tahunAjaran || prev.tahunAjaran,
      }));
    }
  }, []);

  const handleFormChange = (next: SoalRequestInput) => {
    setFormInput(next);
    const kopChanged =
      next.namaInstansi !== formInput.namaInstansi ||
      next.namaDinas !== formInput.namaDinas ||
      next.namaSekolah !== formInput.namaSekolah ||
      next.alamatSekolah !== formInput.alamatSekolah ||
      next.logoPemerintah !== formInput.logoPemerintah ||
      next.logoSekolah !== formInput.logoSekolah ||
      next.namaGuru !== formInput.namaGuru ||
      next.alokasiWaktu !== formInput.alokasiWaktu ||
      next.tahunAjaran !== formInput.tahunAjaran ||
      next.jenisAsesmen !== formInput.jenisAsesmen;

    if (kopChanged) {
      saveKopSettings({
        namaInstansi: next.namaInstansi,
        namaDinas: next.namaDinas,
        namaSekolah: next.namaSekolah,
        alamatSekolah: next.alamatSekolah,
        logoPemerintah: next.logoPemerintah,
        logoSekolah: next.logoSekolah,
        namaGuru: next.namaGuru,
        tahunAjaran: next.tahunAjaran,
      });
      if (currentPackage) {
        const synced: GeneratedSoalPackage = {
          ...currentPackage,
          input: {
            ...currentPackage.input,
            namaInstansi: next.namaInstansi,
            namaDinas: next.namaDinas,
            namaSekolah: next.namaSekolah,
            alamatSekolah: next.alamatSekolah,
            logoPemerintah: next.logoPemerintah,
            logoSekolah: next.logoSekolah,
            namaGuru: next.namaGuru,
            alokasiWaktu: next.alokasiWaktu,
            tahunAjaran: next.tahunAjaran,
            jenisAsesmen: next.jenisAsesmen,
          },
        };
        setCurrentPackage(synced);
        setHistory(savePackageToHistory(synced));
      }
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  };

  const handleGenerate = async () => {
    setErrorMessage(null);
    setIsLoading(true);

    if (window.innerWidth < 1024 && viewerRef.current) {
      viewerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    try {
      const getSectionMaxCount = (target: TargetBagianGambar): number => {
        switch (target) {
          case 'stimulus':
            return formInput.sertakanStimulus ? formInput.jumlahStimulus : 0;
          case 'pilihan_ganda':
            return formInput.jumlahPilihanGanda;
          case 'isian_singkat':
            return formInput.jumlahIsianSingkat;
          case 'uraian':
            return formInput.jumlahUraian;
        }
      };

      const gambarMap = new Map<string, FormGambarItem>();
      const apiGambarPayload = (formInput.gambarSoal ?? [])
        .map((item) => {
          const maxCount = getSectionMaxCount(item.targetBagian);
          if (maxCount <= 0) return null;
          const parts = extractDataUrlParts(item.image.dataUrl);
          gambarMap.set(item.id, item);
          return {
            id: item.id,
            mimeType: item.mimeType || parts.mimeType,
            dataBase64: parts.base64,
            targetBagian: item.targetBagian,
            jumlahSoal: Math.max(1, Math.min(item.jumlahSoal, maxCount)),
            keterangan: item.keterangan.trim(),
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

      const apiPayload = {
        ...formInput,
        logoPemerintah: undefined,
        logoSekolah: undefined,
        gambarSoal: apiGambarPayload,
      };
      const response = await fetch('/api/generate-soal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiPayload),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          data?.error ||
            'Terjadi kendala saat membuat paket soal. Silakan coba lagi.',
        );
      }

      const rawGenerated = data as GeneratedSoalPackage;
      const attachGambar = <
        T extends { gambarRef?: string; gambar?: QuestionImage },
      >(
        items: T[],
      ): T[] =>
        items.map((item) => {
          const matched = item.gambarRef
            ? gambarMap.get(item.gambarRef)
            : undefined;
          if (!matched) return item;
          return {
            ...item,
            gambar: {
              ...matched.image,
              caption: matched.keterangan.trim() || matched.image.caption || '',
            },
          };
        });

      const generated: GeneratedSoalPackage = {
        ...rawGenerated,
        input: {
          ...rawGenerated.input,
          namaInstansi: formInput.namaInstansi,
          namaDinas: formInput.namaDinas,
          namaSekolah: formInput.namaSekolah,
          alamatSekolah: formInput.alamatSekolah,
          logoPemerintah: formInput.logoPemerintah,
          logoSekolah: formInput.logoSekolah,
          gambarSoal: undefined,
        },
        stimulus: attachGambar(rawGenerated.stimulus),
        pilihanGanda: attachGambar(rawGenerated.pilihanGanda),
        isianSingkat: attachGambar(rawGenerated.isianSingkat),
        uraian: attachGambar(rawGenerated.uraian),
      };
      setCurrentPackage(generated);
      setActiveTab('naskah');
      const updatedHistory = savePackageToHistory(generated);
      setHistory(updatedHistory);
      showToast('Paket soal lengkap berhasil dibuat dan disimpan di riwayat.');
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Koneksi ke server gagal. Silakan periksa jaringan Anda dan coba kembali.';
      setErrorMessage(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setFormInput({
      ...DEFAULT_SOAL_INPUT,
      namaInstansi: formInput.namaInstansi,
      namaDinas: formInput.namaDinas,
      namaSekolah: formInput.namaSekolah,
      alamatSekolah: formInput.alamatSekolah,
      logoPemerintah: formInput.logoPemerintah,
      logoSekolah: formInput.logoSekolah,
      namaGuru: formInput.namaGuru,
      tahunAjaran: formInput.tahunAjaran,
      gambarSoal: [],
    });
    setErrorMessage(null);
  };

  const handleCopyText = async () => {
    if (!currentPackage) return;
    try {
      await navigator.clipboard.writeText(formatPackageAsText(currentPackage));
      setCopied(true);
      showToast('Teks naskah soal, kisi-kisi, dan kunci jawaban disalin.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Gagal menyalin otomatis. Silakan gunakan tombol Unduh Word.');
    }
  };

  const handleDownloadWord = () => {
    if (!currentPackage) return;
    downloadAsWordDoc(currentPackage);
    showToast('Dokumen Word (.doc) sedang diunduh.');
  };

  const handlePrint = () => {
    if (!currentPackage) {
      showToast('Buat paket soal terlebih dahulu sebelum mencetak.');
      return;
    }
    window.print();
  };

  const handleUpdatePackage = (updated: GeneratedSoalPackage, silent = false) => {
    setCurrentPackage(updated);
    setHistory(savePackageToHistory(updated));
    if (!silent) {
      showToast('Perubahan butir soal disimpan.');
    }
  };

  const handleSelectHistory = (pkg: GeneratedSoalPackage) => {
    setCurrentPackage(pkg);
    setFormInput({
      ...DEFAULT_SOAL_INPUT,
      ...pkg.input,
      namaInstansi: pkg.input.namaInstansi ?? '',
      namaDinas: pkg.input.namaDinas ?? '',
      alamatSekolah: pkg.input.alamatSekolah ?? '',
      logoPemerintah: pkg.input.logoPemerintah ?? '',
      logoSekolah: pkg.input.logoSekolah ?? '',
      gambarSoal: [],
    });
    setErrorMessage(null);
    setActiveTab('naskah');
    if (viewerRef.current) {
      viewerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDeleteHistory = (id: string) => {
    const updated = deletePackageFromHistory(id);
    setHistory(updated);
    if (currentPackage?.id === id) {
      setCurrentPackage(null);
    }
  };

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const goToTab = (tab: ActiveDocumentTab) => {
    if (!currentPackage) {
      showToast('Silakan buat paket soal terlebih dahulu.');
      scrollToForm();
      return;
    }
    setActiveTab(tab);
    viewerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-sky-100/90 shadow-[0_1px_12px_rgba(14,116,144,0.06)] print-hidden">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-sky-700 via-sky-600 to-teal-600 bg-clip-text text-transparent whitespace-nowrap shrink-0"
          >
            RakitSoal SD
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            aria-label="Navigasi utama"
          >
            <button
              type="button"
              onClick={scrollToForm}
              className="hover:text-sky-700 hover:underline underline-offset-8 decoration-sky-400 decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Generator
            </button>
            <button
              type="button"
              onClick={() => goToTab('naskah')}
              className="hover:text-sky-700 hover:underline underline-offset-8 decoration-sky-400 decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Naskah
            </button>
            <button
              type="button"
              onClick={() => goToTab('kisi-kisi')}
              className="hover:text-sky-700 hover:underline underline-offset-8 decoration-sky-400 decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kisi-Kisi
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="hover:text-sky-700 hover:underline underline-offset-8 decoration-sky-400 decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Riwayat
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={currentPackage ? handlePrint : () => setHistoryOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-700 hover:to-teal-700 rounded-lg shadow-[0_4px_12px_-3px_rgba(2,132,199,0.45)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {currentPackage ? 'Cetak / PDF' : 'Buka Riwayat'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workbench */}
      <main
        id="top"
        className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Zone: Form */}
          <div
            ref={formRef}
            className="lg:col-span-6 xl:col-span-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto studio-scroll rounded-2xl print-hidden"
          >
            <SoalForm
              value={formInput}
              onChange={handleFormChange}
              onSubmit={handleGenerate}
              onReset={handleReset}
              isLoading={isLoading}
              errorMessage={errorMessage}
            />
          </div>

          {/* Right Zone: Printable Document Workspace */}
          <div ref={viewerRef} className="lg:col-span-6 xl:col-span-7 min-w-0">
            <DocumentViewer
              paket={currentPackage}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              isLoading={isLoading}
              onRegenerate={handleGenerate}
              onCopyText={handleCopyText}
              onDownloadWord={handleDownloadWord}
              onPrint={handlePrint}
              onUpdatePackage={handleUpdatePackage}
              copied={copied}
            />
          </div>
        </div>
      </main>

      {/* Minimal quiet footer */}
      <footer className="border-t border-sky-100 bg-white/80 backdrop-blur-sm print-hidden">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            RakitSoal SD · Perangkat asesmen Sekolah Dasar kelas 1–6 · Dibuat oleh{' '}
            <span className="font-semibold text-sky-800">Kombel BISA Bentenna</span>
          </span>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="text-sky-700 hover:text-sky-900 font-medium underline underline-offset-4 decoration-sky-300 cursor-pointer"
          >
            Riwayat tersimpan ({history.length})
          </button>
        </div>
      </footer>

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        items={history}
        activeId={currentPackage?.id ?? null}
        onSelect={handleSelectHistory}
        onDelete={handleDeleteHistory}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-sky-900 text-white text-xs font-medium shadow-[0_12px_30px_-8px_rgba(12,74,110,0.45)] border border-sky-700/40 print-hidden"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
