import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface RawGambarInput {
  id?: string;
  mimeType?: string;
  dataBase64?: string;
  targetBagian?: string;
  jumlahSoal?: number;
  keterangan?: string;
}

interface ValidGambarInput {
  id: string;
  mimeType: string;
  dataBase64: string;
  targetBagian: 'stimulus' | 'pilihan_ganda' | 'isian_singkat' | 'uraian';
  jumlahSoal: number;
  keterangan: string;
}

interface RequestPayload {
  mataPelajaran?: string;
  kelas?: number;
  semester?: number;
  capaianPembelajaran?: string;
  tujuanPembelajaran?: string;
  materiPokok?: string;
  indikatorKetercapaian?: string;
  sertakanStimulus?: boolean;
  jumlahStimulus?: number;
  gayaStimulus?: string;
  jumlahPilihanGanda?: number;
  jumlahIsianSingkat?: number;
  jumlahUraian?: number;
  tingkatKesulitan?: string;
  namaInstansi?: string;
  namaDinas?: string;
  namaSekolah?: string;
  alamatSekolah?: string;
  namaGuru?: string;
  alokasiWaktu?: string;
  tahunAjaran?: string;
  jenisAsesmen?: string;
  gambarSoal?: RawGambarInput[];
}

interface RawOption {
  huruf?: string;
  teks?: string;
}

interface RawStimulus {
  id?: string;
  judul?: string;
  jenis?: string;
  isi?: string;
  gambarRef?: string;
  tabelData?: {
    headers?: string[];
    rows?: string[][];
  };
  catatanSumber?: string;
}

interface RawPG {
  nomor?: number;
  stimulusId?: string;
  gambarRef?: string;
  pertanyaan?: string;
  opsi?: RawOption[];
  kunciJawaban?: string;
  pembahasan?: string;
  indikatorSoal?: string;
  levelKognitif?: string;
  skor?: number;
}

interface RawIsian {
  nomor?: number;
  stimulusId?: string;
  gambarRef?: string;
  pertanyaan?: string;
  kunciJawaban?: string;
  alternatifJawaban?: string;
  pembahasan?: string;
  indikatorSoal?: string;
  levelKognitif?: string;
  skor?: number;
}

interface RawUraian {
  nomor?: number;
  stimulusId?: string;
  gambarRef?: string;
  pertanyaan?: string;
  kunciJawaban?: string;
  rubrikPenskoran?: { kriteria?: string; skor?: number }[];
  pembahasan?: string;
  indikatorSoal?: string;
  levelKognitif?: string;
  skorMaksimal?: number;
}

interface RawPackage {
  judulAsesmen?: string;
  petunjukUmum?: string[];
  stimulus?: RawStimulus[];
  pilihanGanda?: RawPG[];
  isianSingkat?: RawIsian[];
  uraian?: RawUraian[];
  catatanGuru?: string;
}

const getFaseLabel = (kelas: number): string => {
  if (kelas <= 2) return 'Fase A';
  if (kelas <= 4) return 'Fase B';
  return 'Fase C';
};

const getGayaStimulusDesc = (gaya: string): string => {
  switch (gaya) {
    case 'informasi':
      return 'teks informasi pendek / fakta edukatif yang mudah dipahami anak SD';
    case 'tabel':
      return 'tabel data sederhana berisi angka atau daftar fakta (isi field tabelData.headers dan tabelData.rows secara lengkap, serta pengantar singkat pada field isi)';
    case 'percakapan':
      return 'percakapan singkat dan natural antar tokoh siswa SD dalam kehidupan sehari-hari';
    default:
      return 'cerita pendek kontekstual bertema kehidupan sekolah, keluarga, atau lingkungan sekitar anak SD';
  }
};

const getDifficultyDesc = (level: string): string => {
  switch (level) {
    case 'mudah':
      return 'Dominan level dasar (C1–C2 / mengingat dan memahami) dengan sedikit C3 (menerapkan).';
    case 'sedang':
      return 'Dominan level menengah (C2–C3 / memahami dan menerapkan) dengan sedikit C4 (menganalisis sederhana).';
    case 'hots':
      return 'Fokus penalaran kontekstual dan literasi-numerasi SD (C3–C5 sesuai usia kelas, tetap ramah anak dan tidak menjebak).';
    default:
      return 'Proporsional: sekitar 30% mudah (C1–C2), 50% sedang (C3), dan 20% penalaran/HOTS ramah SD (C4).';
  }
};

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    judulAsesmen: {
      type: 'string',
      description: 'Judul singkat asesmen dalam Bahasa Indonesia, misalnya Asesmen Sumatif Matematika.',
    },
    petunjukUmum: {
      type: 'array',
      items: { type: 'string' },
      description: '3 sampai 4 petunjuk pengerjaan soal yang sesuai dengan usia kelas SD.',
    },
    stimulus: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'ID unik singkat, misalnya STIM-1, STIM-2.' },
          judul: { type: 'string', description: 'Judul stimulus yang menarik.' },
          jenis: { type: 'string', description: 'Contoh: Cerita Kontekstual, Teks Informasi, Tabel Data, atau Percakapan.' },
          isi: { type: 'string', description: 'Isi lengkap wacana atau pengantar stimulus. Gunakan baris baru bila berupa dialog atau paragraf.' },
          gambarRef: { type: 'string', description: 'ID gambar yang diunggah (misalnya GAMBAR-1) jika stimulus ini memakai gambar tersebut.' },
          tabelData: {
            type: 'object',
            properties: {
              headers: {
                type: 'array',
                items: { type: 'string' },
              },
              rows: {
                type: 'array',
                items: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
            },
          },
          catatanSumber: { type: 'string', description: 'Opsional, misalnya Ilustrasi konteks pembelajaran kelas.' },
        },
        required: ['id', 'judul', 'jenis', 'isi'],
      },
    },
    pilihanGanda: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nomor: { type: 'integer' },
          stimulusId: { type: 'string', description: 'ID stimulus terkait jika mengacu pada stimulus, kosongkan jika soal mandiri.' },
          gambarRef: { type: 'string', description: 'ID gambar yang diunggah (misalnya GAMBAR-1) jika butir ini mengacu pada gambar tersebut.' },
          pertanyaan: { type: 'string' },
          opsi: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                huruf: { type: 'string' },
                teks: { type: 'string' },
              },
              required: ['huruf', 'teks'],
            },
          },
          kunciJawaban: { type: 'string', description: 'Satu huruf kapital opsi yang benar, misalnya A, B, C, atau D.' },
          pembahasan: { type: 'string', description: 'Penjelasan runtut mengapa kunci benar dan langkah penyelesaiannya.' },
          indikatorSoal: { type: 'string', description: 'Kalimat indikator soal operasional untuk kisi-kisi (contoh: Disajikan..., peserta didik dapat...).' },
          levelKognitif: { type: 'string', description: 'Contoh: C1 (Mengingat), C2 (Memahami), C3 (Menerapkan), C4 (Menganalisis).' },
          skor: { type: 'integer' },
        },
        required: [
          'nomor',
          'pertanyaan',
          'opsi',
          'kunciJawaban',
          'pembahasan',
          'indikatorSoal',
          'levelKognitif',
          'skor',
        ],
      },
    },
    isianSingkat: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nomor: { type: 'integer' },
          stimulusId: { type: 'string' },
          gambarRef: { type: 'string', description: 'ID gambar yang diunggah (misalnya GAMBAR-1) jika butir ini mengacu pada gambar tersebut.' },
          pertanyaan: { type: 'string', description: 'Soal isian singkat atau kalimat melengkapi dengan tanda titik-titik (..........).' },
          kunciJawaban: { type: 'string' },
          alternatifJawaban: { type: 'string', description: 'Variasi jawaban lain yang masih diterima bila ada.' },
          pembahasan: { type: 'string' },
          indikatorSoal: { type: 'string' },
          levelKognitif: { type: 'string' },
          skor: { type: 'integer' },
        },
        required: [
          'nomor',
          'pertanyaan',
          'kunciJawaban',
          'pembahasan',
          'indikatorSoal',
          'levelKognitif',
          'skor',
        ],
      },
    },
    uraian: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nomor: { type: 'integer' },
          stimulusId: { type: 'string' },
          gambarRef: { type: 'string', description: 'ID gambar yang diunggah (misalnya GAMBAR-1) jika butir ini mengacu pada gambar tersebut.' },
          pertanyaan: { type: 'string' },
          kunciJawaban: { type: 'string', description: 'Contoh jawaban lengkap dan jelas.' },
          rubrikPenskoran: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                kriteria: { type: 'string' },
                skor: { type: 'integer' },
              },
              required: ['kriteria', 'skor'],
            },
          },
          pembahasan: { type: 'string' },
          indikatorSoal: { type: 'string' },
          levelKognitif: { type: 'string' },
          skorMaksimal: { type: 'integer' },
        },
        required: [
          'nomor',
          'pertanyaan',
          'kunciJawaban',
          'rubrikPenskoran',
          'pembahasan',
          'indikatorSoal',
          'levelKognitif',
          'skorMaksimal',
        ],
      },
    },
    catatanGuru: {
      type: 'string',
      description: 'Tips singkat pelaksanaan asesmen atau diferensiasi untuk guru kelas.',
    },
  },
  required: [
    'judulAsesmen',
    'petunjukUmum',
    'stimulus',
    'pilihanGanda',
    'isianSingkat',
    'uraian',
    'catatanGuru',
  ],
};

function sanitizeInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function safeParseJson(text: string): RawPackage {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Respons AI kosong.');
  }
  try {
    return JSON.parse(trimmed) as RawPackage;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as RawPackage;
    }
    throw new Error('Format JSON dari AI tidak valid.');
  }
}

function mapGeminiError(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'Kunci API Gemini tidak valid atau belum aktif. Silakan periksa pengaturan di panel Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Batas penggunaan layanan AI sedang tercapai. Tunggu beberapa saat lalu coba klik buat paket soal kembali.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'Model AI yang diminta tidak ditemukan. Silakan coba lagi.',
    };
  }
  return {
    status: 500,
    message: 'Gagal menyusun paket soal dari AI. Silakan periksa koneksi atau coba beberapa saat lagi.',
  };
}

const app = express();
app.use(express.json({ limit: '6mb' }));

app.post('/api/generate-soal', async (req, res) => {
  const body = (req.body ?? {}) as RequestPayload;

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Kunci API Gemini belum tersedia di server. Silakan periksa pengaturan di panel Settings > Secrets.',
    });
    return;
  }

  const mataPelajaran = String(body.mataPelajaran ?? '').trim();
  const capaianPembelajaran = String(body.capaianPembelajaran ?? '').trim();
  const tujuanPembelajaran = String(body.tujuanPembelajaran ?? '').trim();
  const materiPokok = String(body.materiPokok ?? '').trim();
  const indikatorKetercapaian = String(body.indikatorKetercapaian ?? '').trim();

  if (!mataPelajaran || !tujuanPembelajaran || !materiPokok || !indikatorKetercapaian) {
    res.status(400).json({
      error: 'Mohon lengkapi Mata Pelajaran, Tujuan Pembelajaran, Materi Pokok, dan Indikator Ketercapaian terlebih dahulu.',
    });
    return;
  }

  const kelas = sanitizeInt(body.kelas, 4, 1, 6);
  const semester: 1 | 2 = Number(body.semester) === 2 ? 2 : 1;
  const sertakanStimulus = Boolean(body.sertakanStimulus);
  const jumlahStimulus = sertakanStimulus ? sanitizeInt(body.jumlahStimulus, 1, 1, 3) : 0;
  const gayaStimulus = String(body.gayaStimulus ?? 'cerita');
  const jumlahPilihanGanda = sanitizeInt(body.jumlahPilihanGanda, 5, 0, 20);
  const jumlahIsianSingkat = sanitizeInt(body.jumlahIsianSingkat, 3, 0, 15);
  const jumlahUraian = sanitizeInt(body.jumlahUraian, 2, 0, 10);
  const tingkatKesulitan = String(body.tingkatKesulitan ?? 'proporsional');
  const totalSoal = jumlahPilihanGanda + jumlahIsianSingkat + jumlahUraian;

  if (totalSoal < 1) {
    res.status(400).json({
      error: 'Pilih minimal 1 butir soal (Pilihan Ganda, Isian Singkat & Melengkapi, atau Uraian).',
    });
    return;
  }

  if (totalSoal > 35) {
    res.status(400).json({
      error: 'Total maksimal adalah 35 butir soal per paket agar kualitas kisi-kisi dan pembahasan tetap optimal.',
    });
    return;
  }

  const faseKurikulum = getFaseLabel(kelas);
  const jumlahOpsiPG = kelas <= 2 ? 3 : 4;
  const daftarHuruf = kelas <= 2 ? 'A, B, dan C' : 'A, B, C, dan D';

  const systemInstruction = [
    'Anda adalah seorang pakar kurikulum dan penyusun naskah asesmen Sekolah Dasar (SD) Indonesia berpengalaman (Kurikulum Merdeka).',
    'Tugas Anda adalah membuat paket asesmen SD siap cetak dalam Bahasa Indonesia baku, ramah anak, bebas ambigu, dan akurat secara konsep maupun perhitungan.',
    `Gaya bahasa dan kedalaman kognitif WAJIB sesuai dengan perkembangan siswa SD Kelas ${kelas} (${faseKurikulum}):`,
    kelas <= 2
      ? '- Gunakan kalimat pendek, kata-kata sederhana, konkret, akrab dengan kehidupan sehari-hari anak usia 6–8 tahun. Pilihan ganda wajib 3 opsi (A, B, C).'
      : kelas <= 4
        ? '- Gunakan kalimat komunikatif dan jelas, kontekstual di rumah/sekolah/lingkungan sekitar anak usia 8–10 tahun. Pilihan ganda wajib 4 opsi (A, B, C, D).'
        : '- Gunakan kalimat efektif dan bernalar, kontekstual literasi-numerasi untuk anak usia 10–12 tahun. Pilihan ganda wajib 4 opsi (A, B, C, D).',
    'Aturan ketepatan jawaban:',
    '- Pastikan hanya ADA SATU jawaban benar yang tidak terbantahkan untuk setiap soal pilihan ganda.',
    '- Periksa ulang seluruh perhitungan matematika atau fakta IPAS/PPKn/Bahasa sebelum menulis kunci jawaban dan pembahasan.',
    '- Distribusikan huruf kunci jawaban pilihan ganda secara acak dan merata (jangan semua A atau semua B).',
    '- Untuk soal isian singkat & melengkapi, gunakan tanda titik-titik (..........) di dalam kalimat rumpang atau pertanyaan singkat.',
    '- Untuk soal uraian, berikan contoh jawaban lengkap beserta rubrik penskoran yang jelas dan jumlah skor rubrik tepat sama dengan skorMaksimal.',
    '- Tulis seluruh output menggunakan Bahasa Indonesia yang baik dan benar (kecuali untuk mata pelajaran Bahasa Inggris / Bahasa Daerah, soal boleh menggunakan bahasa mata pelajaran dengan petunjuk dan pembahasan dalam Bahasa Indonesia).',
    '- Jangan menambahkan teks markdown seperti **tebal** atau ``` di dalam JSON.',
  ].join('\n');

  const ALLOWED_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
  const ALLOWED_TARGETS = new Set(['stimulus', 'pilihan_ganda', 'isian_singkat', 'uraian']);
  const targetMaxMap = {
    stimulus: jumlahStimulus,
    pilihan_ganda: jumlahPilihanGanda,
    isian_singkat: jumlahIsianSingkat,
    uraian: jumlahUraian,
  };
  const targetLabelMap = {
    stimulus: 'Stimulus',
    pilihan_ganda: 'Pilihan Ganda',
    isian_singkat: 'Isian Singkat & Melengkapi',
    uraian: 'Uraian',
  };

  const validGambar: ValidGambarInput[] = (Array.isArray(body.gambarSoal) ? body.gambarSoal : [])
    .slice(0, 4)
    .map((g, idx) => {
      const mimeType = String(g.mimeType ?? '').toLowerCase();
      const dataBase64 = String(g.dataBase64 ?? '').trim();
      const rawTarget = String(g.targetBagian ?? 'pilihan_ganda');
      const targetBagian = (
        ALLOWED_TARGETS.has(rawTarget) ? rawTarget : 'pilihan_ganda'
      ) as ValidGambarInput['targetBagian'];
      const maxForTarget = targetMaxMap[targetBagian];
      return {
        id: String(g.id || `GAMBAR-${idx + 1}`).trim(),
        mimeType,
        dataBase64,
        targetBagian,
        jumlahSoal: maxForTarget > 0 ? sanitizeInt(g.jumlahSoal, 1, 1, maxForTarget) : 0,
        keterangan: String(g.keterangan ?? '').trim(),
      };
    })
    .filter(
      (g) =>
        ALLOWED_MIMES.has(g.mimeType) &&
        g.dataBase64.length > 0 &&
        g.dataBase64.length < 2_500_000 &&
        g.jumlahSoal > 0,
    );

  const gambarInstructions =
    validGambar.length > 0
      ? [
          '',
          'Instruksi GAMBAR YANG DIUNGGAH (WAJIB diikuti dengan teliti):',
          '- Amati secara visual seluruh gambar yang dilampirkan di bawah.',
          ...validGambar.map(
            (g) =>
              `- ${g.id} (Pasang di bagian ${targetLabelMap[g.targetBagian]}, tepat ${g.jumlahSoal} ${g.targetBagian === 'stimulus' ? 'stimulus' : 'soal'}):${g.keterangan ? ` Fokus/keterangan guru: "${g.keterangan}".` : ''} Buat isi ${g.targetBagian === 'stimulus' ? 'stimulus' : 'pertanyaan, opsi/jawaban, dan pembahasan'} yang secara langsung merujuk dan sesuai dengan detail nyata pada ${g.id} (misalnya "Perhatikan gambar di atas/samping!"), serta isi field gambarRef dengan "${g.id}".`,
          ),
          '- Pastikan jumlah item yang memakai setiap gambarRef tepat sesuai permintaan di atas.',
        ].join('\n')
      : '';

  const prompt = [
    'Buatkan satu paket asesmen Sekolah Dasar yang lengkap berdasarkan data berikut:',
    `- Mata Pelajaran: ${mataPelajaran}`,
    `- Kelas / Fase: Kelas ${kelas} (${faseKurikulum})`,
    `- Semester: ${semester} (${semester === 1 ? 'Ganjil' : 'Genap'})`,
    `- Jenis Asesmen: ${String(body.jenisAsesmen || 'Asesmen Sumatif Lingkup Materi').trim()}`,
    ...(capaianPembelajaran ? [`- Capaian Pembelajaran (CP): ${capaianPembelajaran}`] : []),
    `- Tujuan Pembelajaran (TP): ${tujuanPembelajaran}`,
    `- Materi Pokok / Konteks Pembelajaran: ${materiPokok}`,
    `- Indikator Ketercapaian / Bukti Belajar (IKTP): ${indikatorKetercapaian}`,
    `- Tingkat Kesulitan: ${getDifficultyDesc(tingkatKesulitan)}`,
    '',
    'Komposisi paket yang WAJIB dihasilkan tepat sesuai jumlah berikut:',
    sertakanStimulus
      ? `- Stimulus: Tepat ${jumlahStimulus} stimulus berupa ${getGayaStimulusDesc(gayaStimulus)}. Hubungkan beberapa soal ke stimulus tersebut menggunakan field stimulusId (misalnya "STIM-1").`
      : '- Stimulus: 0 (kosongkan array stimulus menjadi [] dan jangan isi stimulusId pada soal).',
    `- Pilihan Ganda Biasa: Tepat ${jumlahPilihanGanda} soal (${jumlahOpsiPG} opsi jawaban: ${daftarHuruf}), skor 1 per soal, nomor mulai dari 1.`,
    `- Isian Singkat & Melengkapi: Tepat ${jumlahIsianSingkat} soal, skor 2 per soal, nomor melanjutkan setelah Pilihan Ganda.`,
    `- Uraian: Tepat ${jumlahUraian} soal, skorMaksimal 4 per soal, nomor melanjutkan setelah Isian Singkat.`,
    gambarInstructions,
    '',
    'Jika jumlah suatu jenis soal adalah 0, kembalikan array kosong [] untuk jenis tersebut.',
    'Pastikan setiap butir memiliki indikatorSoal operasional yang rapi, levelKognitif, kunciJawaban, dan pembahasan yang edukatif.',
  ].join('\n');

  const interactionInput =
    validGambar.length > 0
      ? [
          ...validGambar.flatMap((g) => [
            {
              type: 'text' as const,
              text: `Referensi ${g.id} untuk bagian ${targetLabelMap[g.targetBagian]} (${g.jumlahSoal} ${g.targetBagian === 'stimulus' ? 'stimulus' : 'soal'})${g.keterangan ? ` — ${g.keterangan}` : ''}:`,
            },
            {
              type: 'image' as const,
              mime_type: g.mimeType,
              data: g.dataBase64,
            },
          ]),
          { type: 'text' as const, text: prompt },
        ]
      : prompt;

  let parsed: RawPackage | null = null;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: interactionInput,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'medium',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
      });

      const outputText = interaction.output_text ?? '';
      parsed = safeParseJson(outputText);
      break;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('api_key_invalid') || msg.includes('permission_denied') || msg.includes('403')) {
        break;
      }
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }
  }

  if (!parsed) {
    console.error('Generate soal error:', lastError);
    const mapped = mapGeminiError(lastError);
    res.status(mapped.status).json({ error: mapped.message });
    return;
  }

  // Normalize numbering, opsi letters, stimulus links, gambarRef, scores, and build consistent kisi-kisi
  const allowedLetters = kelas <= 2 ? ['A', 'B', 'C'] : ['A', 'B', 'C', 'D'];
  const validGambarIds = new Set(validGambar.map((g) => g.id));
  const cleanGambarRef = (raw?: string): string | undefined => {
    const trimmed = String(raw ?? '').trim();
    return trimmed && validGambarIds.has(trimmed) ? trimmed : undefined;
  };

  const stimulus = (Array.isArray(parsed.stimulus) ? parsed.stimulus : [])
    .slice(0, jumlahStimulus)
    .map((s, idx) => {
      const id = (s.id || `STIM-${idx + 1}`).trim();
      const rawTable = s.tabelData;
      const hasValidTable =
        rawTable &&
        Array.isArray(rawTable.headers) &&
        rawTable.headers.length > 0 &&
        Array.isArray(rawTable.rows) &&
        rawTable.rows.length > 0;
      const gambarRef = cleanGambarRef(s.gambarRef);
      return {
        id,
        judul: (s.judul || `Stimulus ${idx + 1}`).trim(),
        jenis: (s.jenis || 'Konteks Pembelajaran').trim(),
        isi: (s.isi || '').trim(),
        ...(gambarRef ? { gambarRef } : {}),
        ...(hasValidTable
          ? {
              tabelData: {
                headers: rawTable.headers!.map((h) => String(h)),
                rows: rawTable.rows!.map((r) =>
                  Array.isArray(r) ? r.map((cell) => String(cell)) : [],
                ),
              },
            }
          : {}),
        ...(s.catatanSumber ? { catatanSumber: String(s.catatanSumber).trim() } : {}),
      };
    });

  const validStimulusIds = new Set(stimulus.map((s) => s.id));
  let runningNomor = 1;

  const pilihanGanda = (Array.isArray(parsed.pilihanGanda) ? parsed.pilihanGanda : [])
    .slice(0, jumlahPilihanGanda)
    .map((q) => {
      const nomor = runningNomor++;
      const normalizedOpsi = (Array.isArray(q.opsi) ? q.opsi : [])
        .slice(0, allowedLetters.length)
        .map((opt, idx) => ({
          huruf: allowedLetters[idx] ?? String(opt.huruf || '').toUpperCase().slice(0, 1),
          teks: String(opt.teks ?? '').trim(),
        }));
      const rawKey = String(q.kunciJawaban ?? 'A').trim().toUpperCase().slice(0, 1);
      const kunciJawaban = allowedLetters.includes(rawKey) ? rawKey : allowedLetters[0];
      const stimId = q.stimulusId && validStimulusIds.has(q.stimulusId.trim())
        ? q.stimulusId.trim()
        : undefined;
      const gambarRef = cleanGambarRef(q.gambarRef);
      return {
        nomor,
        ...(stimId ? { stimulusId: stimId } : {}),
        ...(gambarRef ? { gambarRef } : {}),
        pertanyaan: String(q.pertanyaan ?? '').trim(),
        opsi: normalizedOpsi,
        kunciJawaban,
        pembahasan: String(q.pembahasan ?? '').trim(),
        indikatorSoal: String(q.indikatorSoal ?? indikatorKetercapaian).trim(),
        levelKognitif: String(q.levelKognitif ?? 'C2 (Memahami)').trim(),
        skor: sanitizeInt(q.skor, 1, 1, 5),
      };
    });

  const isianSingkat = (Array.isArray(parsed.isianSingkat) ? parsed.isianSingkat : [])
    .slice(0, jumlahIsianSingkat)
    .map((q) => {
      const nomor = runningNomor++;
      const stimId = q.stimulusId && validStimulusIds.has(q.stimulusId.trim())
        ? q.stimulusId.trim()
        : undefined;
      const gambarRef = cleanGambarRef(q.gambarRef);
      return {
        nomor,
        ...(stimId ? { stimulusId: stimId } : {}),
        ...(gambarRef ? { gambarRef } : {}),
        pertanyaan: String(q.pertanyaan ?? '').trim(),
        kunciJawaban: String(q.kunciJawaban ?? '').trim(),
        ...(q.alternatifJawaban ? { alternatifJawaban: String(q.alternatifJawaban).trim() } : {}),
        pembahasan: String(q.pembahasan ?? '').trim(),
        indikatorSoal: String(q.indikatorSoal ?? indikatorKetercapaian).trim(),
        levelKognitif: String(q.levelKognitif ?? 'C2 (Memahami)').trim(),
        skor: sanitizeInt(q.skor, 2, 1, 5),
      };
    });

  const uraian = (Array.isArray(parsed.uraian) ? parsed.uraian : [])
    .slice(0, jumlahUraian)
    .map((q) => {
      const nomor = runningNomor++;
      const stimId = q.stimulusId && validStimulusIds.has(q.stimulusId.trim())
        ? q.stimulusId.trim()
        : undefined;
      const gambarRef = cleanGambarRef(q.gambarRef);
      const rubrik = (Array.isArray(q.rubrikPenskoran) ? q.rubrikPenskoran : [])
        .filter((r) => r && r.kriteria)
        .map((r) => ({
          kriteria: String(r.kriteria ?? '').trim(),
          skor: sanitizeInt(r.skor, 1, 1, 10),
        }));
      const rubricTotal = rubrik.reduce((acc, r) => acc + r.skor, 0);
      const skorMaksimal = rubricTotal > 0 ? rubricTotal : sanitizeInt(q.skorMaksimal, 4, 2, 10);
      return {
        nomor,
        ...(stimId ? { stimulusId: stimId } : {}),
        ...(gambarRef ? { gambarRef } : {}),
        pertanyaan: String(q.pertanyaan ?? '').trim(),
        kunciJawaban: String(q.kunciJawaban ?? '').trim(),
        rubrikPenskoran:
          rubrik.length > 0
            ? rubrik
            : [
                {
                  kriteria: 'Menjawab lengkap, tepat, dan runtut sesuai konsep.',
                  skor: skorMaksimal,
                },
              ],
        pembahasan: String(q.pembahasan ?? '').trim(),
        indikatorSoal: String(q.indikatorSoal ?? indikatorKetercapaian).trim(),
        levelKognitif: String(q.levelKognitif ?? 'C3 (Menerapkan)').trim(),
        skorMaksimal,
      };
    });

  // Deterministically guarantee exact requested gambarRef count per target section
  const enforceSectionGambar = <T extends { gambarRef?: string }>(
    items: T[],
    target: ValidGambarInput['targetBagian'],
  ) => {
    const specs = validGambar.filter((g) => g.targetBagian === target);
    if (specs.length === 0 || items.length === 0) return;

    const assignedCounts = new Map<string, number>();
    const validIdsForTarget = new Set(specs.map((g) => g.id));
    const maxMap = new Map(specs.map((g) => [g.id, g.jumlahSoal]));

    // Clear refs not targeting this section or exceeding quota
    for (const item of items) {
      if (!item.gambarRef) continue;
      if (!validIdsForTarget.has(item.gambarRef)) {
        delete item.gambarRef;
        continue;
      }
      const used = assignedCounts.get(item.gambarRef) ?? 0;
      const limit = maxMap.get(item.gambarRef) ?? 0;
      if (used >= limit) {
        delete item.gambarRef;
      } else {
        assignedCounts.set(item.gambarRef, used + 1);
      }
    }

    // Fill missing quota onto unassigned items sequentially
    for (const spec of specs) {
      let used = assignedCounts.get(spec.id) ?? 0;
      for (const item of items) {
        if (used >= spec.jumlahSoal) break;
        if (!item.gambarRef) {
          item.gambarRef = spec.id;
          used++;
        }
      }
      assignedCounts.set(spec.id, used);
    }
  };

  enforceSectionGambar(stimulus, 'stimulus');
  enforceSectionGambar(pilihanGanda, 'pilihan_ganda');
  enforceSectionGambar(isianSingkat, 'isian_singkat');
  enforceSectionGambar(uraian, 'uraian');

  const kisiKisi = [
    ...pilihanGanda.map((q) => ({
      noUrut: 0,
      nomorSoal: q.nomor,
      tujuanPembelajaran,
      materiPokok,
      indikatorSoal: q.indikatorSoal,
      bentukSoal: 'Pilihan Ganda',
      levelKognitif: q.levelKognitif,
      kunciRingkas: q.kunciJawaban,
      bobotSkor: q.skor,
    })),
    ...isianSingkat.map((q) => ({
      noUrut: 0,
      nomorSoal: q.nomor,
      tujuanPembelajaran,
      materiPokok,
      indikatorSoal: q.indikatorSoal,
      bentukSoal: 'Isian Singkat & Melengkapi',
      levelKognitif: q.levelKognitif,
      kunciRingkas: q.kunciJawaban,
      bobotSkor: q.skor,
    })),
    ...uraian.map((q) => ({
      noUrut: 0,
      nomorSoal: q.nomor,
      tujuanPembelajaran,
      materiPokok,
      indikatorSoal: q.indikatorSoal,
      bentukSoal: 'Uraian',
      levelKognitif: q.levelKognitif,
      kunciRingkas: 'Lihat rubrik uraian',
      bobotSkor: q.skorMaksimal,
    })),
  ].map((row, idx) => ({ ...row, noUrut: idx + 1 }));

  const totalSkor = kisiKisi.reduce((acc, row) => acc + row.bobotSkor, 0);

  const normalizedInput = {
    mataPelajaran,
    kelas,
    semester,
    capaianPembelajaran,
    tujuanPembelajaran,
    materiPokok,
    indikatorKetercapaian,
    sertakanStimulus,
    jumlahStimulus,
    gayaStimulus,
    jumlahPilihanGanda,
    jumlahIsianSingkat,
    jumlahUraian,
    tingkatKesulitan,
    namaInstansi: String(body.namaInstansi ?? '').trim(),
    namaDinas: String(body.namaDinas ?? '').trim(),
    namaSekolah: String(body.namaSekolah ?? '').trim(),
    alamatSekolah: String(body.alamatSekolah ?? '').trim(),
    logoPemerintah: '',
    logoSekolah: '',
    namaGuru: String(body.namaGuru ?? '').trim(),
    alokasiWaktu: String(body.alokasiWaktu ?? '').trim() || '60 Menit',
    tahunAjaran: String(body.tahunAjaran ?? '').trim() || '2026/2027',
    jenisAsesmen: String(body.jenisAsesmen ?? '').trim() || 'Asesmen Sumatif Lingkup Materi',
  };

  res.json({
    id: `paket-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    input: normalizedInput,
    judulAsesmen:
      (parsed.judulAsesmen || '').trim() ||
      `${normalizedInput.jenisAsesmen} ${mataPelajaran} Kelas ${kelas}`,
    faseKurikulum,
    petunjukUmum:
      Array.isArray(parsed.petunjukUmum) && parsed.petunjukUmum.length > 0
        ? parsed.petunjukUmum.map((p) => String(p).trim()).filter(Boolean)
        : [
            'Tulislah nama lengkap, kelas, dan nomor absen pada kolom yang tersedia.',
            'Berdoalah sebelum mengerjakan soal.',
            'Bacalah setiap soal dan bacaan dengan teliti sebelum menjawab.',
            'Periksa kembali jawabanmu sebelum dikumpulkan kepada guru.',
          ],
    stimulus,
    pilihanGanda,
    isianSingkat,
    uraian,
    kisiKisi,
    totalSkor,
    catatanGuru:
      (parsed.catatanGuru || '').trim() ||
      'Guru dapat memberikan bimbingan membaca bagi peserta didik yang masih membutuhkan pendampingan tanpa mengubah substansi jawaban.',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RakitSoal SD server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
