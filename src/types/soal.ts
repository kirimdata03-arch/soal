export type LevelKesulitan = 'proporsional' | 'mudah' | 'sedang' | 'hots';

export type GayaStimulus =
  | 'cerita'
  | 'informasi'
  | 'tabel'
  | 'percakapan';

export type ImagePosition = 'atas' | 'samping' | 'bawah';
export type ImageSize = 'kecil' | 'sedang' | 'besar';
export type TargetBagianGambar =
  | 'stimulus'
  | 'pilihan_ganda'
  | 'isian_singkat'
  | 'uraian';

export interface QuestionImage {
  dataUrl: string;
  position: ImagePosition;
  size: ImageSize;
  caption?: string;
  aspectRatio?: number;
}

export interface FormGambarItem {
  id: string;
  image: QuestionImage;
  mimeType: string;
  targetBagian: TargetBagianGambar;
  jumlahSoal: number;
  keterangan: string;
}

export interface SoalRequestInput {
  mataPelajaran: string;
  kelas: number; // 1 - 6
  semester: 1 | 2;
  capaianPembelajaran?: string;
  tujuanPembelajaran: string;
  materiPokok: string;
  indikatorKetercapaian: string;
  sertakanStimulus: boolean;
  jumlahStimulus: number;
  gayaStimulus: GayaStimulus;
  jumlahPilihanGanda: number;
  jumlahIsianSingkat: number;
  jumlahUraian: number;
  tingkatKesulitan: LevelKesulitan;
  namaInstansi: string;
  namaDinas: string;
  namaSekolah: string;
  alamatSekolah: string;
  logoPemerintah: string;
  logoSekolah: string;
  namaGuru: string;
  alokasiWaktu: string;
  tahunAjaran: string;
  jenisAsesmen: string;
  gambarSoal?: FormGambarItem[];
}

export interface StimulusItem {
  id: string;
  judul: string;
  jenis: string;
  isi: string;
  gambar?: QuestionImage;
  gambarRef?: string;
  tabelData?: {
    headers: string[];
    rows: string[][];
  };
  catatanSumber?: string;
}

export interface PilihanGandaItem {
  nomor: number;
  stimulusId?: string;
  pertanyaan: string;
  gambar?: QuestionImage;
  gambarRef?: string;
  opsi: {
    huruf: string;
    teks: string;
  }[];
  kunciJawaban: string;
  pembahasan: string;
  indikatorSoal: string;
  levelKognitif: string;
  skor: number;
}

export interface IsianSingkatItem {
  nomor: number;
  stimulusId?: string;
  pertanyaan: string;
  gambar?: QuestionImage;
  gambarRef?: string;
  kunciJawaban: string;
  alternatifJawaban?: string;
  pembahasan: string;
  indikatorSoal: string;
  levelKognitif: string;
  skor: number;
}

export interface UraianItem {
  nomor: number;
  stimulusId?: string;
  pertanyaan: string;
  gambar?: QuestionImage;
  gambarRef?: string;
  kunciJawaban: string;
  rubrikPenskoran: {
    kriteria: string;
    skor: number;
  }[];
  pembahasan: string;
  indikatorSoal: string;
  levelKognitif: string;
  skorMaksimal: number;
}

export interface KisiKisiRow {
  noUrut: number;
  nomorSoal: number;
  tujuanPembelajaran: string;
  materiPokok: string;
  indikatorSoal: string;
  bentukSoal: string;
  levelKognitif: string;
  kunciRingkas: string;
  bobotSkor: number;
}

export interface GeneratedSoalPackage {
  id: string;
  createdAt: string;
  input: SoalRequestInput;
  judulAsesmen: string;
  faseKurikulum: string;
  petunjukUmum: string[];
  stimulus: StimulusItem[];
  pilihanGanda: PilihanGandaItem[];
  isianSingkat: IsianSingkatItem[];
  uraian: UraianItem[];
  kisiKisi: KisiKisiRow[];
  totalSkor: number;
  catatanGuru: string;
}

export type ActiveDocumentTab =
  | 'naskah'
  | 'kisi-kisi'
  | 'kunci'
  | 'lengkap';
