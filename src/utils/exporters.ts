import {
  formatAlamatKop,
  formatKelasTerbilang,
  formatKopJudulAsesmen,
} from '../data/curriculum';
import type { GeneratedSoalPackage, QuestionImage } from '../types/soal';

const HISTORY_STORAGE_KEY = 'rakitsoal_sd_history_v1';
const MAX_HISTORY_ITEMS = 25;

export function escapeHtml(value: string): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatPackageAsText(pkg: GeneratedSoalPackage): string {
  const lines: string[] = [];
  const { input } = pkg;

  if (input.namaInstansi) {
    lines.push(input.namaInstansi.toUpperCase());
  }
  if (input.namaDinas) {
    lines.push(input.namaDinas.toUpperCase());
  }
  if (input.namaSekolah) {
    lines.push(input.namaSekolah.toUpperCase());
  }
  if (input.alamatSekolah) {
    lines.push(formatAlamatKop(input.alamatSekolah));
  }
  lines.push('');
  lines.push(formatKopJudulAsesmen(input.jenisAsesmen, input.semester));
  lines.push(`TAHUN PELAJARAN ${input.tahunAjaran}`);
  lines.push(`Mata Pelajaran : ${input.mataPelajaran}`);
  lines.push(`Kelas          : ${formatKelasTerbilang(input.kelas)}`);
  lines.push(`Alokasi Waktu  : ${input.alokasiWaktu}`);
  lines.push('Nama           : ________________________');
  lines.push('NISN           : ________________________');
  lines.push('');
  lines.push('Petunjuk Umum:');
  pkg.petunjukUmum.forEach((p, idx) => {
    lines.push(`${idx + 1}. ${p}`);
  });

  if (pkg.stimulus.length > 0) {
    lines.push('');
    lines.push('=== STIMULUS / BACAAN ===');
    pkg.stimulus.forEach((s, idx) => {
      lines.push(`[${s.id}] Stimulus ${idx + 1}: ${s.judul} (${s.jenis})`);
      lines.push(s.isi);
      if (s.tabelData && s.tabelData.headers.length > 0) {
        lines.push(s.tabelData.headers.join(' | '));
        s.tabelData.rows.forEach((r) => lines.push(r.join(' | ')));
      }
      lines.push('');
    });
  }

  if (pkg.pilihanGanda.length > 0) {
    lines.push('');
    lines.push('=== I. PILIHAN GANDA ===');
    pkg.pilihanGanda.forEach((q) => {
      const ref = q.stimulusId ? ` (Perhatikan ${q.stimulusId})` : '';
      lines.push(`${q.nomor}.${ref} ${q.pertanyaan}`);
      q.opsi.forEach((opt) => {
        lines.push(`   ${opt.huruf}. ${opt.teks}`);
      });
      lines.push('');
    });
  }

  if (pkg.isianSingkat.length > 0) {
    lines.push('');
    lines.push('=== II. ISIAN SINGKAT & MELENGKAPI ===');
    pkg.isianSingkat.forEach((q) => {
      const ref = q.stimulusId ? ` (Perhatikan ${q.stimulusId})` : '';
      lines.push(`${q.nomor}.${ref} ${q.pertanyaan}`);
      lines.push('');
    });
  }

  if (pkg.uraian.length > 0) {
    lines.push('');
    lines.push('=== III. URAIAN ===');
    pkg.uraian.forEach((q) => {
      const ref = q.stimulusId ? ` (Perhatikan ${q.stimulusId})` : '';
      lines.push(`${q.nomor}.${ref} ${q.pertanyaan}`);
      lines.push('   Jawab: ________________________________________________');
      lines.push('');
    });
  }

  lines.push('');
  lines.push('=== KISI-KISI SOAL ===');
  if (input.capaianPembelajaran) {
    lines.push(`Capaian Pembelajaran (CP): ${input.capaianPembelajaran}`);
  }
  lines.push(`Tujuan Pembelajaran (TP): ${input.tujuanPembelajaran}`);
  pkg.kisiKisi.forEach((row) => {
    lines.push(
      `No. ${row.nomorSoal} | ${row.bentukSoal} | ${row.levelKognitif} | Indikator: ${row.indikatorSoal} | Kunci: ${row.kunciRingkas} | Skor: ${row.bobotSkor}`,
    );
  });
  lines.push(`Total Skor Maksimal: ${pkg.totalSkor}`);

  lines.push('');
  lines.push('=== KUNCI JAWABAN & PEMBAHASAN ===');
  pkg.pilihanGanda.forEach((q) => {
    lines.push(`No. ${q.nomor} (PG) — Kunci: ${q.kunciJawaban} (Skor ${q.skor})`);
    lines.push(`Pembahasan: ${q.pembahasan}`);
    lines.push('');
  });
  pkg.isianSingkat.forEach((q) => {
    const alt = q.alternatifJawaban ? ` (Alternatif diterima: ${q.alternatifJawaban})` : '';
    lines.push(`No. ${q.nomor} (Isian) — Kunci: ${q.kunciJawaban}${alt} (Skor ${q.skor})`);
    lines.push(`Pembahasan: ${q.pembahasan}`);
    lines.push('');
  });
  pkg.uraian.forEach((q) => {
    lines.push(`No. ${q.nomor} (Uraian) — Skor Maksimal: ${q.skorMaksimal}`);
    lines.push(`Contoh Jawaban: ${q.kunciJawaban}`);
    lines.push('Rubrik Penskoran:');
    q.rubrikPenskoran.forEach((r) => lines.push(`  - ${r.kriteria} (Skor: ${r.skor})`));
    lines.push(`Pembahasan: ${q.pembahasan}`);
    lines.push('');
  });

  if (pkg.catatanGuru) {
    lines.push(`Catatan Guru: ${pkg.catatanGuru}`);
  }

  return lines.join('\n');
}

function getWordImageWidth(img: QuestionImage): number {
  if (img.position === 'samping') {
    if (img.size === 'kecil') return 115;
    if (img.size === 'besar') return 220;
    return 165;
  }
  if (img.size === 'kecil') return 150;
  if (img.size === 'besar') return 380;
  return 250;
}

function renderWordImageTag(img: QuestionImage): string {
  const width = getWordImageWidth(img);
  const safeSrc = img.dataUrl.startsWith('data:image/') ? img.dataUrl : '';
  if (!safeSrc) return '';
  const captionHtml = img.caption
    ? `<p style="margin:3px 0 0 0;font-size:9pt;font-style:italic;color:#475569;">${escapeHtml(img.caption)}</p>`
    : '';
  return `<div style="margin:4px 0;"><img src="${safeSrc}" width="${width}" alt="${escapeHtml(img.caption || 'Gambar soal')}" style="max-width:100%;height:auto;border:1px solid #cbd5e1;" />${captionHtml}</div>`;
}

export function downloadAsWordDoc(pkg: GeneratedSoalPackage): void {
  const { input } = pkg;

  const stimulusHtml = pkg.stimulus
    .map((s, idx) => {
      const tableHtml =
        s.tabelData && s.tabelData.headers.length > 0
          ? `<table style="width:100%;border-collapse:collapse;margin-top:8px;font-size:10pt;">
              <thead>
                <tr>
                  ${s.tabelData.headers
                    .map(
                      (h) =>
                        `<th style="border:1px solid #334155;padding:5px 8px;background:#f1f5f9;text-align:left;">${escapeHtml(h)}</th>`,
                    )
                    .join('')}
                </tr>
              </thead>
              <tbody>
                ${s.tabelData.rows
                  .map(
                    (row) =>
                      `<tr>${row
                        .map(
                          (cell) =>
                            `<td style="border:1px solid #64748b;padding:5px 8px;">${escapeHtml(cell)}</td>`,
                        )
                        .join('')}</tr>`,
                  )
                  .join('')}
              </tbody>
            </table>`
          : '';
      const imgTag = s.gambar ? renderWordImageTag(s.gambar) : '';
      const contentHtml =
        s.gambar?.position === 'samping'
          ? `<table style="width:100%;border-collapse:collapse;"><tr><td style="vertical-align:top;padding-right:12px;"><p style="margin:0;white-space:pre-line;line-height:1.5;">${escapeHtml(s.isi)}</p></td><td style="vertical-align:top;width:${getWordImageWidth(s.gambar) + 12}px;">${imgTag}</td></tr></table>`
          : `${s.gambar?.position === 'atas' ? imgTag : ''}<p style="margin:0;white-space:pre-line;line-height:1.5;">${escapeHtml(s.isi)}</p>${s.gambar?.position === 'bawah' ? imgTag : ''}`;

      return `<div style="border:1px solid #64748b;background:#f8fafc;padding:10px 14px;margin:10px 0;">
        <p style="margin:0 0 4px 0;font-weight:bold;font-size:10.5pt;">Stimulus ${idx + 1} (${escapeHtml(s.id)}): ${escapeHtml(s.judul)} — <i>${escapeHtml(s.jenis)}</i></p>
        ${contentHtml}
        ${tableHtml}
      </div>`;
    })
    .join('');

  const pgHtml = pkg.pilihanGanda
    .map((q) => {
      const optionsHtml = `<table style="border-collapse:collapse;margin-left:18px;width:95%;">
          ${q.opsi
            .map(
              (o) =>
                `<tr><td style="width:24px;vertical-align:top;padding:1px 0;">${escapeHtml(o.huruf)}.</td><td style="padding:1px 0;">${escapeHtml(o.teks)}</td></tr>`,
            )
            .join('')}
        </table>`;
      const imgTag = q.gambar ? renderWordImageTag(q.gambar) : '';
      const stemHtml = `<p style="margin:0 0 4px 0;"><b>${q.nomor}.</b> ${q.stimulusId ? `<i>(Perhatikan ${escapeHtml(q.stimulusId)})</i> ` : ''}${escapeHtml(q.pertanyaan)}</p>`;

      if (q.gambar?.position === 'samping') {
        return `<table style="width:100%;border-collapse:collapse;margin-bottom:10px;"><tr><td style="vertical-align:top;padding-right:12px;">${stemHtml}${optionsHtml}</td><td style="vertical-align:top;width:${getWordImageWidth(q.gambar) + 12}px;">${imgTag}</td></tr></table>`;
      }
      return `<div style="margin-bottom:10px;">${q.gambar?.position === 'atas' ? `<div style="margin-left:18px;">${imgTag}</div>` : ''}${stemHtml}${q.gambar?.position === 'bawah' ? `<div style="margin-left:18px;">${imgTag}</div>` : ''}${optionsHtml}</div>`;
    })
    .join('');

  const isianHtml = pkg.isianSingkat
    .map((q) => {
      const imgTag = q.gambar ? renderWordImageTag(q.gambar) : '';
      const stemHtml = `<p style="margin:0 0 10px 0;"><b>${q.nomor}.</b> ${q.stimulusId ? `<i>(Perhatikan ${escapeHtml(q.stimulusId)})</i> ` : ''}${escapeHtml(q.pertanyaan)}</p>`;
      if (q.gambar?.position === 'samping') {
        return `<table style="width:100%;border-collapse:collapse;margin-bottom:10px;"><tr><td style="vertical-align:top;padding-right:12px;">${stemHtml}</td><td style="vertical-align:top;width:${getWordImageWidth(q.gambar) + 12}px;">${imgTag}</td></tr></table>`;
      }
      return `<div style="margin-bottom:10px;">${q.gambar?.position === 'atas' ? `<div style="margin-left:18px;">${imgTag}</div>` : ''}${stemHtml}${q.gambar?.position === 'bawah' ? `<div style="margin-left:18px;">${imgTag}</div>` : ''}</div>`;
    })
    .join('');

  const uraianHtml = pkg.uraian
    .map((q) => {
      const imgTag = q.gambar ? renderWordImageTag(q.gambar) : '';
      const stemHtml = `<p style="margin:0 0 6px 0;"><b>${q.nomor}.</b> ${q.stimulusId ? `<i>(Perhatikan ${escapeHtml(q.stimulusId)})</i> ` : ''}${escapeHtml(q.pertanyaan)}</p>`;
      const linesHtml = `<p style="margin:0;color:#64748b;">Jawab: ________________________________________________________________________</p><p style="margin:6px 0 0 0;color:#64748b;">_______________________________________________________________________________</p>`;
      if (q.gambar?.position === 'samping') {
        return `<table style="width:100%;border-collapse:collapse;margin-bottom:14px;"><tr><td style="vertical-align:top;padding-right:12px;">${stemHtml}${linesHtml}</td><td style="vertical-align:top;width:${getWordImageWidth(q.gambar) + 12}px;">${imgTag}</td></tr></table>`;
      }
      return `<div style="margin-bottom:14px;">${q.gambar?.position === 'atas' ? `<div style="margin-left:18px;">${imgTag}</div>` : ''}${stemHtml}${q.gambar?.position === 'bawah' ? `<div style="margin-left:18px;">${imgTag}</div>` : ''}${linesHtml}</div>`;
    })
    .join('');

  const kisiHtml = `<table style="width:100%;border-collapse:collapse;font-size:9.5pt;">
    <thead>
      <tr>
        <th style="border:1px solid #334155;padding:6px;background:#f1f5f9;">No.</th>
        <th style="border:1px solid #334155;padding:6px;background:#f1f5f9;">Bentuk Soal</th>
        <th style="border:1px solid #334155;padding:6px;background:#f1f5f9;">Indikator Soal</th>
        <th style="border:1px solid #334155;padding:6px;background:#f1f5f9;">Level Kognitif</th>
        <th style="border:1px solid #334155;padding:6px;background:#f1f5f9;">No. Soal</th>
        <th style="border:1px solid #334155;padding:6px;background:#f1f5f9;">Kunci / Skor</th>
      </tr>
    </thead>
    <tbody>
      ${pkg.kisiKisi
        .map(
          (row) => `<tr>
            <td style="border:1px solid #64748b;padding:5px;text-align:center;">${row.noUrut}</td>
            <td style="border:1px solid #64748b;padding:5px;">${escapeHtml(row.bentukSoal)}</td>
            <td style="border:1px solid #64748b;padding:5px;">${escapeHtml(row.indikatorSoal)}</td>
            <td style="border:1px solid #64748b;padding:5px;text-align:center;">${escapeHtml(row.levelKognitif)}</td>
            <td style="border:1px solid #64748b;padding:5px;text-align:center;">${row.nomorSoal}</td>
            <td style="border:1px solid #64748b;padding:5px;">${escapeHtml(row.kunciRingkas)} (${row.bobotSkor})</td>
          </tr>`,
        )
        .join('')}
    </tbody>
  </table>
  <p style="margin-top:8px;font-weight:bold;">Total Skor Maksimal: ${pkg.totalSkor}</p>`;

  const kunciHtml = [
    ...pkg.pilihanGanda.map(
      (q) =>
        `<div style="margin-bottom:8px;"><p style="margin:0;"><b>No. ${q.nomor} (Pilihan Ganda) — Kunci: ${escapeHtml(q.kunciJawaban)}</b> (Skor ${q.skor})</p><p style="margin:2px 0 0 0;">Pembahasan: ${escapeHtml(q.pembahasan)}</p></div>`,
    ),
    ...pkg.isianSingkat.map(
      (q) =>
        `<div style="margin-bottom:8px;"><p style="margin:0;"><b>No. ${q.nomor} (Isian Singkat) — Kunci: ${escapeHtml(q.kunciJawaban)}</b>${q.alternatifJawaban ? ` <i>(Alternatif: ${escapeHtml(q.alternatifJawaban)})</i>` : ''} (Skor ${q.skor})</p><p style="margin:2px 0 0 0;">Pembahasan: ${escapeHtml(q.pembahasan)}</p></div>`,
    ),
    ...pkg.uraian.map(
      (q) =>
        `<div style="margin-bottom:10px;">
          <p style="margin:0;"><b>No. ${q.nomor} (Uraian) — Skor Maksimal: ${q.skorMaksimal}</b></p>
          <p style="margin:2px 0;">Contoh Jawaban: ${escapeHtml(q.kunciJawaban)}</p>
          <ul style="margin:2px 0 2px 18px;padding:0;">
            ${q.rubrikPenskoran.map((r) => `<li>${escapeHtml(r.kriteria)} (Skor: ${r.skor})</li>`).join('')}
          </ul>
          <p style="margin:2px 0 0 0;">Pembahasan: ${escapeHtml(q.pembahasan)}</p>
        </div>`,
    ),
  ].join('');

  const logoPemHtml =
    input.logoPemerintah && input.logoPemerintah.startsWith('data:image/')
      ? `<img src="${input.logoPemerintah}" width="66" alt="Logo Pemerintah" style="height:auto;max-height:66px;" />`
      : '';
  const logoSekHtml =
    input.logoSekolah && input.logoSekolah.startsWith('data:image/')
      ? `<img src="${input.logoSekolah}" width="66" alt="Logo Sekolah" style="height:auto;max-height:66px;" />`
      : '';

  const kopLinesHtml = `
    ${input.namaInstansi ? `<p style="margin:0;font-weight:bold;font-size:12pt;text-transform:uppercase;line-height:1.25;">${escapeHtml(input.namaInstansi)}</p>` : ''}
    ${input.namaDinas ? `<p style="margin:0;font-weight:bold;font-size:12pt;text-transform:uppercase;line-height:1.25;">${escapeHtml(input.namaDinas)}</p>` : ''}
    ${input.namaSekolah ? `<p style="margin:0;font-weight:bold;font-size:14pt;text-transform:uppercase;line-height:1.25;">${escapeHtml(input.namaSekolah)}</p>` : ''}
    ${input.alamatSekolah ? `<p style="margin:2px 0 0 0;font-size:9.5pt;color:#0f172a;line-height:1.2;">${escapeHtml(formatAlamatKop(input.alamatSekolah))}</p>` : ''}
  `;

  const kopHeaderHtml =
    logoPemHtml || logoSekHtml
      ? `<table style="width:100%;border-collapse:collapse;margin-bottom:6px;">
          <tr>
            <td style="width:82px;text-align:center;vertical-align:middle;">${logoPemHtml}</td>
            <td style="text-align:center;vertical-align:middle;">${kopLinesHtml}</td>
            <td style="width:82px;text-align:center;vertical-align:middle;">${logoSekHtml}</td>
          </tr>
        </table>`
      : `<div style="text-align:center;margin-bottom:6px;">${kopLinesHtml}</div>`;

  const doubleRuleHtml = `<table style="width:100%;border-collapse:collapse;margin:0;"><tr><td style="border-top:2.5pt solid #000000;border-bottom:1pt solid #000000;height:3px;font-size:1px;line-height:1px;">&nbsp;</td></tr></table>`;
  const judulAsesmenUpper = escapeHtml(
    formatKopJudulAsesmen(input.jenisAsesmen, input.semester),
  );

  const htmlDocument = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(pkg.judulAsesmen)}</title>
  <style>
    @page WordSection1 {
      size: 215mm 330mm;
      margin: 14mm 16mm 16mm 16mm;
    }
    div.WordSection1 {
      page: WordSection1;
    }
    body { font-family: "Times New Roman", serif; font-size: 11pt; color: #000000; line-height: 1.5; }
    h1 { font-size: 13pt; margin: 0 0 4px 0; text-align: center; }
    h2 { font-size: 11.5pt; margin: 16px 0 6px 0; border-bottom: 1px solid #cbd5e1; padding-bottom: 2px; }
    p, li, td { line-height: 1.5; }
  </style>
</head>
<body>
  <div class="WordSection1">
  ${kopHeaderHtml}
  ${doubleRuleHtml}
  <p style="text-align:center;font-weight:bold;font-size:12pt;margin:12px 0 0 0;text-transform:uppercase;">${judulAsesmenUpper}</p>
  <p style="text-align:center;font-weight:bold;font-size:11.5pt;margin:2px 0 12px 0;text-transform:uppercase;">TAHUN PELAJARAN ${escapeHtml(input.tahunAjaran)}</p>
  <table style="width:100%;border-collapse:collapse;margin:6px 0 12px 0;font-size:11pt;line-height:150%;">
    <tr>
      <td style="width:118px;padding:4px 0;vertical-align:top;line-height:150%;">Mata Pelajaran</td>
      <td style="width:14px;padding:4px 0;vertical-align:top;line-height:150%;">:</td>
      <td style="width:36%;padding:4px 8px 4px 0;vertical-align:top;line-height:150%;">${escapeHtml(input.mataPelajaran)}</td>
      <td style="width:54px;padding:4px 0;vertical-align:top;line-height:150%;">Nama</td>
      <td style="width:14px;padding:4px 0;vertical-align:top;line-height:150%;">:</td>
      <td style="border-bottom:1px solid #000000;padding:4px 0;line-height:150%;">&nbsp;</td>
    </tr>
    <tr>
      <td style="padding:4px 0;vertical-align:top;line-height:150%;">Kelas</td>
      <td style="padding:4px 0;vertical-align:top;line-height:150%;">:</td>
      <td style="padding:4px 8px 4px 0;vertical-align:top;line-height:150%;">${escapeHtml(formatKelasTerbilang(input.kelas))}</td>
      <td style="padding:4px 0;vertical-align:top;line-height:150%;">NISN</td>
      <td style="padding:4px 0;vertical-align:top;line-height:150%;">:</td>
      <td style="border-bottom:1px solid #000000;padding:4px 0;line-height:150%;">&nbsp;</td>
    </tr>
    <tr>
      <td style="padding:4px 0;vertical-align:top;line-height:150%;">Alokasi Waktu</td>
      <td style="padding:4px 0;vertical-align:top;line-height:150%;">:</td>
      <td style="padding:4px 8px 4px 0;vertical-align:top;line-height:150%;">${escapeHtml(input.alokasiWaktu)}</td>
      <td colspan="3" style="padding:4px 0;line-height:150%;"></td>
    </tr>
  </table>
  ${doubleRuleHtml}
  <p style="margin:12px 0 3px 0;font-size:11pt;"><b>Petunjuk Umum:</b></p>
  <ol style="margin:0 0 12px 20px;padding:0;font-size:11pt;">
    ${pkg.petunjukUmum.map((p) => `<li style="margin-bottom:2px;">${escapeHtml(p)}</li>`).join('')}
  </ol>
  ${stimulusHtml}
  ${pkg.pilihanGanda.length > 0 ? `<h2>I. Pilihan Ganda</h2>${pgHtml}` : ''}
  ${pkg.isianSingkat.length > 0 ? `<h2>II. Isian Singkat &amp; Melengkapi</h2>${isianHtml}` : ''}
  ${pkg.uraian.length > 0 ? `<h2>III. Uraian</h2>${uraianHtml}` : ''}
  <br clear="all" style="page-break-before:always" />
  <h1>KISI-KISI PENULISAN SOAL</h1>
  <p style="font-size:10pt;margin:4px 0 8px 0;"><b>Mata Pelajaran:</b> ${escapeHtml(input.mataPelajaran)} | <b>Kelas:</b> ${input.kelas} (${escapeHtml(pkg.faseKurikulum)}) | <b>Semester:</b> ${input.semester}</p>
  ${input.capaianPembelajaran ? `<p style="font-size:10pt;margin:0 0 4px 0;"><b>Capaian Pembelajaran (CP):</b> ${escapeHtml(input.capaianPembelajaran)}</p>` : ''}
  <p style="font-size:10pt;margin:0 0 8px 0;"><b>Tujuan Pembelajaran (TP):</b> ${escapeHtml(input.tujuanPembelajaran)}</p>
  ${kisiHtml}
  <br clear="all" style="page-break-before:always" />
  <h1>KUNCI JAWABAN, RUBRIK &amp; PEMBAHASAN</h1>
  ${kunciHtml}
  ${pkg.catatanGuru ? `<p style="margin-top:12px;font-size:10pt;"><b>Catatan Guru:</b> ${escapeHtml(pkg.catatanGuru)}</p>` : ''}
  </div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', htmlDocument], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = `${input.mataPelajaran}_Kelas_${input.kelas}_Smt_${input.semester}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  link.href = url;
  link.download = `RakitSoal_${safeName}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function loadHistory(): GeneratedSoalPackage[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePackageToHistory(pkg: GeneratedSoalPackage): GeneratedSoalPackage[] {
  try {
    const current = loadHistory().filter((item) => item.id !== pkg.id);
    const updated = [pkg, ...current].slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function deletePackageFromHistory(id: string): GeneratedSoalPackage[] {
  try {
    const updated = loadHistory().filter((item) => item.id !== id);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}
