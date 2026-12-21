import type { GayaStimulus, LevelKesulitan, SoalRequestInput } from '../types/soal';

export const MATA_PELAJARAN_SD: string[] = [
  'Pendidikan Pancasila (PPKn)',
  'Bahasa Indonesia',
  'Matematika',
  'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
  'Pendidikan Agama Islam dan Budi Pekerti',
  'Pendidikan Agama Kristen dan Budi Pekerti',
  'Pendidikan Agama Katolik dan Budi Pekerti',
  'Pendidikan Agama Hindu dan Budi Pekerti',
  'Pendidikan Agama Buddha dan Budi Pekerti',
  'Pendidikan Agama Khonghucu dan Budi Pekerti',
  'Bahasa Inggris',
  'Seni Rupa',
  'Seni Musik',
  'Seni Tari',
  'Seni Teater',
  'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
  'Muatan Lokal (Bahasa Daerah)',
  'Koding dan Kecerdasan Artifisial',
  'Lainnya',
];

export const JENIS_ASESMEN_OPTIONS: string[] = [
  'Asesmen Sumatif Lingkup Materi',
  'Asesmen Formatif Harian',
  'Asesmen Sumatif Tengah Semester (ASTS)',
  'Asesmen Sumatif Akhir Semester (ASAS)',
  'Latihan Soal / Pengayaan',
];

export const GAYA_STIMULUS_OPTIONS: {
  value: GayaStimulus;
  label: string;
  desc: string;
}[] = [
  {
    value: 'cerita',
    label: 'Cerita Kontekstual',
    desc: 'Narasi pendek kehidupan sehari-hari anak SD.',
  },
  {
    value: 'informasi',
    label: 'Teks Informasi',
    desc: 'Bacaan fakta edukatif dan pengetahuan umum.',
  },
  {
    value: 'tabel',
    label: 'Data / Tabel',
    desc: 'Tabel angka atau daftar fakta untuk bernalar.',
  },
  {
    value: 'percakapan',
    label: 'Percakapan',
    desc: 'Dialog singkat antar siswa di sekolah atau rumah.',
  },
];

export const TINGKAT_KESULITAN_OPTIONS: {
  value: LevelKesulitan;
  label: string;
  desc: string;
}[] = [
  { value: 'proporsional', label: 'Proporsional', desc: '30% mudah, 50% sedang, 20% HOTS' },
  { value: 'mudah', label: 'Dasar (C1–C2)', desc: 'Mengingat & memahami konsep' },
  { value: 'sedang', label: 'Menengah (C2–C3)', desc: 'Memahami & menerapkan' },
  { value: 'hots', label: 'Penalaran (HOTS)', desc: 'Aplikasi kontekstual & analisis' },
];

export function getFaseInfo(kelas: number): { fase: string; rentang: string; jumlahOpsi: number } {
  if (kelas <= 2) {
    return { fase: 'Fase A', rentang: 'Kelas 1–2', jumlahOpsi: 3 };
  }
  if (kelas <= 4) {
    return { fase: 'Fase B', rentang: 'Kelas 3–4', jumlahOpsi: 4 };
  }
  return { fase: 'Fase C', rentang: 'Kelas 5–6', jumlahOpsi: 4 };
}

const KELAS_TERBILANG: Record<number, string> = {
  1: 'Satu',
  2: 'Dua',
  3: 'Tiga',
  4: 'Empat',
  5: 'Lima',
  6: 'Enam',
};

export function formatKelasTerbilang(kelas: number): string {
  const kata = KELAS_TERBILANG[kelas];
  return kata ? `${kelas} (${kata})` : String(kelas);
}

export function formatAlamatKop(alamat: string): string {
  const trimmed = alamat.trim();
  if (!trimmed) return '';
  return /^alamat\s*:/i.test(trimmed) ? trimmed : `Alamat : ${trimmed}`;
}

export function formatKopJudulAsesmen(jenisAsesmen: string, semester: 1 | 2): string {
  const semLabel = semester === 1 ? 'GANJIL' : 'GENAP';
  const cleaned = (jenisAsesmen || 'Asesmen Sumatif Akhir Semester')
    .replace(/\s*\((ASAS|ASTS|STS|SAS|PAS|PAT)\)\s*/gi, '')
    .trim()
    .toUpperCase();
  if (/GANJIL|GENAP/i.test(cleaned)) {
    return cleaned;
  }
  if (/SEMESTER$/i.test(cleaned)) {
    return `${cleaned} ${semLabel}`;
  }
  return `${cleaned} SEMESTER ${semLabel}`;
}

export const DEFAULT_SOAL_INPUT: SoalRequestInput = {
  mataPelajaran: 'Matematika',
  kelas: 4,
  semester: 1,
  capaianPembelajaran: '',
  tujuanPembelajaran: '',
  materiPokok: '',
  indikatorKetercapaian: '',
  sertakanStimulus: true,
  jumlahStimulus: 1,
  gayaStimulus: 'cerita',
  jumlahPilihanGanda: 5,
  jumlahIsianSingkat: 3,
  jumlahUraian: 2,
  tingkatKesulitan: 'proporsional',
  namaInstansi: 'PEMERINTAH KABUPATEN LUWU UTARA',
  namaDinas: 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
  namaSekolah: 'UPT SD NEGERI 029 BENTENNA',
  alamatSekolah: 'Jl. Trans Sulawesi Desa Baebunta Kec. Baebunta Kab. Luwu Utara',
  logoPemerintah: '',
  logoSekolah: '',
  namaGuru: '',
  alokasiWaktu: '60 Menit',
  tahunAjaran: '2026/2027',
  jenisAsesmen: 'Asesmen Sumatif Akhir Semester (ASAS)',
};

export interface SoalPreset {
  id: string;
  label: string;
  sublabel: string;
  data: Partial<SoalRequestInput>;
}

export const QUICK_PRESETS: SoalPreset[] = [
  {
    id: 'mtk-kls-4',
    label: 'Matematika Kelas 4',
    sublabel: 'Pecahan Senilai',
    data: {
      mataPelajaran: 'Matematika',
      kelas: 4,
      semester: 1,
      capaianPembelajaran:
        'Pada akhir Fase B, peserta didik dapat menunjukkan pemahaman dan intuisi bilangan (number sense) pada pecahan dengan pembilang satu dan penyebut yang sama, serta mengenali pecahan senilai menggunakan gambar dan simbol matematika.',
      tujuanPembelajaran:
        'Peserta didik dapat membandingkan dan mengurutkan antar-pecahan dengan pembilang satu dan antar-pecahan dengan penyebut yang sama, serta mengenali pecahan senilai.',
      materiPokok: 'Pecahan senilai dan membandingkan pecahan dalam pembagian makanan di kantin atau rumah.',
      indikatorKetercapaian:
        'Peserta didik dapat menentukan pecahan senilai, membandingkan dua pecahan menggunakan tanda >, <, atau =, serta menyelesaikan soal cerita pembagian bagian yang sama besar.',
      sertakanStimulus: true,
      jumlahStimulus: 1,
      gayaStimulus: 'cerita',
      jumlahPilihanGanda: 5,
      jumlahIsianSingkat: 3,
      jumlahUraian: 2,
      tingkatKesulitan: 'proporsional',
    },
  },
  {
    id: 'ipas-kls-5',
    label: 'IPAS Kelas 5',
    sublabel: 'Rantai Makanan',
    data: {
      mataPelajaran: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
      kelas: 5,
      semester: 1,
      capaianPembelajaran:
        'Pada akhir Fase C, peserta didik menyelidiki bagaimana hubungan saling ketergantungan antarkomponen biotik dan abiotik dapat memengaruhi kestabilan suatu ekosistem di lingkungan sekitarnya.',
      tujuanPembelajaran:
        'Peserta didik mampu menyelidiki hubungan saling ketergantungan antarkomponen biotik dan abiotik dalam ekosistem melalui rantai makanan dan jaring-jaring makanan.',
      materiPokok: 'Ekosistem sawah dan kebun: peran produsen, konsumen tingkat I–III, dan pengurai.',
      indikatorKetercapaian:
        'Peserta didik dapat mengidentifikasi peran makhluk hidup dalam rantai makanan, menyusun urutan aliran energi, serta memprediksi dampak jika salah satu populasi menurun drastis.',
      sertakanStimulus: true,
      jumlahStimulus: 1,
      gayaStimulus: 'tabel',
      jumlahPilihanGanda: 5,
      jumlahIsianSingkat: 3,
      jumlahUraian: 2,
      tingkatKesulitan: 'proporsional',
    },
  },
  {
    id: 'bindo-kls-2',
    label: 'B. Indonesia Kelas 2',
    sublabel: 'Teks Cerita Pendek',
    data: {
      mataPelajaran: 'Bahasa Indonesia',
      kelas: 2,
      semester: 1,
      capaianPembelajaran:
        'Pada akhir Fase A, peserta didik mampu membaca kata-kata yang dikenalinya sehari-hari dengan fasih, memahami informasi dari bacaan dan tayangan tentang diri dan lingkungan, serta menulis kalimat sederhana dengan tanda baca dasar.',
      tujuanPembelajaran:
        'Peserta didik mampu memahami informasi pokok dari bacaan pendek, mengenali perasaan tokoh, serta menulis kalimat sederhana menggunakan huruf kapital dan tanda titik.',
      materiPokok: 'Membaca cerita pendek bertema kerja sama menjaga kebersihan kamar dan ruang kelas.',
      indikatorKetercapaian:
        'Peserta didik dapat menyebutkan tokoh dan isi cerita, melengkapi kalimat dengan kosakata yang tepat, serta memperbaiki penulisan huruf kapital pada nama orang dan awal kalimat.',
      sertakanStimulus: true,
      jumlahStimulus: 1,
      gayaStimulus: 'cerita',
      jumlahPilihanGanda: 5,
      jumlahIsianSingkat: 3,
      jumlahUraian: 2,
      tingkatKesulitan: 'mudah',
    },
  },
  {
    id: 'ppkn-kls-6',
    label: 'PPKn Kelas 6',
    sublabel: 'Nilai Pancasila',
    data: {
      mataPelajaran: 'Pendidikan Pancasila (PPKn)',
      kelas: 6,
      semester: 2,
      capaianPembelajaran:
        'Pada akhir Fase C, peserta didik mampu memahami dan menyajikan hubungan antarsila dalam Pancasila sebagai suatu kesatuan yang utuh serta mengamalkan nilai-nilai Pancasila dalam kehidupan keluarga, sekolah, dan masyarakat.',
      tujuanPembelajaran:
        'Peserta didik dapat mengidentifikasi bentuk penerapan nilai-nilai Pancasila dalam kehidupan bermasyarakat serta memahami makna musyawarah untuk mufakat.',
      materiPokok: 'Penerapan sila ke-1 sampai ke-5 Pancasila dalam kegiatan gotong royong dan pemilihan ketua kelas.',
      indikatorKetercapaian:
        'Peserta didik dapat mengaitkan contoh perilaku sehari-hari dengan sila Pancasila yang sesuai, menentukan sikap terbaik dalam perbedaan pendapat, dan menjelaskan manfaat musyawarah.',
      sertakanStimulus: true,
      jumlahStimulus: 1,
      gayaStimulus: 'percakapan',
      jumlahPilihanGanda: 5,
      jumlahIsianSingkat: 3,
      jumlahUraian: 2,
      tingkatKesulitan: 'hots',
    },
  },
];
