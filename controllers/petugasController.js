const P = require('../models/pengajuanModel');
const Audit = require('../models/auditModel');
const { STATUS } = require('../config/options');

const LABEL = { menunggu: 'Menunggu', diproses: 'Diproses', selesai: 'Selesai' };
const esc = (v) => String(v ?? '').replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

exports.dashboard = async (req, res) => {
  const [list, counts, logs] = await Promise.all([P.listAll(), P.countByStatus(), Audit.latest()]);

  const stats = { menunggu: 0, diproses: 0, selesai: 0 };
  counts.forEach((c) => (stats[c.status] = c.total));
  const total = stats.menunggu + stats.diproses + stats.selesai;

  const id = Number(req.query.id);
  const sel = Number.isInteger(id) && id > 0 ? await P.findDetail(id) : null;

  res.render('petugas', { title: 'Dashboard Petugas', list, stats, total, logs, sel, STATUS_LIST: STATUS });
};

exports.update = async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!Number.isInteger(id) || !STATUS.includes(status)) {
    req.session.flash = { type: 'err', text: 'Data tidak valid.' };
    return res.redirect('/petugas/dashboard');
  }
  const pesan = String(req.body.pesan_siswa || '').trim().slice(0, 1000) || null;
  const catatan = String(req.body.catatan_internal || '').trim().slice(0, 2000) || null;

  await P.updateByPetugas(id, status, pesan, catatan);
  await Audit.log(req.session.user.id, 'ubah_pengajuan', `Pengajuan #${id} → ${status}`);
  req.session.flash = { type: 'ok', text: 'Perubahan tersimpan.' };
  res.redirect(`/petugas/dashboard?id=${id}`);
};

exports.exportCsv = async (req, res) => {
  const rows = await P.exportRows();
  const cols = ['nama', 'kelas', 'alamat', 'status_tinggal', 'kondisi_hunian', 'kondisi_keluarga',
    'kendala', 'tidak_ingin_menjawab', 'status', 'pesan_siswa', 'catatan_internal', 'updated_at'];

  const e = (v) => {
    let s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // cegah CSV formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => e(r[c])).join(','))].join('\r\n');

  await Audit.log(req.session.user.id, 'ekspor_laporan', `${rows.length} baris`);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="laporan-pengajuan.csv"');
  res.send('\uFEFF' + csv); // BOM agar Excel membaca UTF-8
};

// Ekspor hasil formulir satu siswa ke Word (.doc). Catatan internal TIDAK disertakan.
exports.exportWord = async (req, res) => {
  const id = Number(req.params.id);
  const d = Number.isInteger(id) && id > 0 ? await P.findDetail(id) : null;
  if (!d) return res.status(404).send('Data tidak ditemukan.');

  const baris = [
    ['Nama', d.nama],
    ['Kelas', d.kelas],
    ['Terakhir diperbarui', new Date(d.updated_at).toLocaleString('id-ID')],
  ];
  if (d.tidak_ingin_menjawab) {
    baris.push(['Keterangan', 'Siswa memilih belum ingin menjawab.']);
  } else {
    baris.push(['Alamat', d.alamat], ['Status tinggal', d.status_tinggal], ['Kondisi hunian', d.kondisi_hunian],
      ['Kondisi keluarga', d.kondisi_keluarga], ['Kendala', d.kendala]);
  }
  baris.push(['Status pengajuan', LABEL[d.status]], ['Pesan untuk siswa', d.pesan_siswa]);

  const rows = baris.map(([k, v]) =>
    `<tr><th>${esc(k)}</th><td>${esc(v || '-').replace(/\n/g, '<br>')}</td></tr>`).join('');

  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>Hasil Formulir</title>
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #111; }
  h1 { font-size: 18pt; margin-bottom: 2pt; }
  p.sub { color: #666; font-size: 10pt; margin-top: 0; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #999; padding: 6pt 8pt; vertical-align: top; text-align: left; }
  th { background: #eeeeee; width: 30%; }
</style></head>
<body>
  <h1>Hasil Pengisian Formulir Siswa</h1>
  <p class="sub">Pendataan Kondisi dan Dukungan Siswa</p>
  <table>${rows}</table>
  <p class="sub">Dokumen ini bersifat rahasia. Dicetak: ${esc(new Date().toLocaleString('id-ID'))}</p>
</body></html>`;

  const aman = String(d.nama).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'siswa';
  await Audit.log(req.session.user.id, 'ekspor_word', `Pengajuan #${id}`);
  res.setHeader('Content-Type', 'application/msword; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="hasil-formulir-${aman}.doc"`);
  res.send('\uFEFF' + html);
};
