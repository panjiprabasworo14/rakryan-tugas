const db = require('../config/db');

// Untuk siswa: kolom catatan_internal SENGAJA tidak ikut di-SELECT
exports.findBySiswa = async (siswaId) => {
  const [rows] = await db.execute(
    `SELECT id, alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala, foto,
            tidak_ingin_menjawab, status, pesan_siswa, updated_at
       FROM pengajuan WHERE siswa_id = ?`, [siswaId]);
  return rows[0] || null;
};

// Siswa menyimpan/mengubah data -> status kembali "menunggu" agar ditinjau ulang
exports.upsert = async (siswaId, d) => {
  await db.execute(
    `INSERT INTO pengajuan
       (siswa_id, alamat, status_tinggal, kondisi_hunian, kondisi_keluarga, kendala, tidak_ingin_menjawab, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'menunggu')
     ON DUPLICATE KEY UPDATE
       alamat = VALUES(alamat), status_tinggal = VALUES(status_tinggal),
       kondisi_hunian = VALUES(kondisi_hunian), kondisi_keluarga = VALUES(kondisi_keluarga),
       kendala = VALUES(kendala), tidak_ingin_menjawab = VALUES(tidak_ingin_menjawab),
       status = 'menunggu'`,
    [siswaId, d.alamat, d.status_tinggal, d.kondisi_hunian, d.kondisi_keluarga, d.kendala, d.tidak_ingin_menjawab]);
};

// ---- Foto ----
exports.getFotoBySiswa = async (siswaId) => {
  const [rows] = await db.execute('SELECT foto FROM pengajuan WHERE siswa_id = ?', [siswaId]);
  return rows[0] ? rows[0].foto : null;
};

exports.setFoto = async (siswaId, nama) => {
  await db.execute('UPDATE pengajuan SET foto = ? WHERE siswa_id = ?', [nama, siswaId]);
};

exports.findFotoById = async (id) => {
  const [rows] = await db.execute('SELECT siswa_id, foto FROM pengajuan WHERE id = ?', [id]);
  return rows[0] || null;
};

// ---- Untuk petugas ----
exports.listAll = async () => {
  const [rows] = await db.execute(
    `SELECT p.id, p.status, p.updated_at, u.nama, u.kelas
       FROM pengajuan p JOIN users u ON u.id = p.siswa_id
      ORDER BY p.updated_at DESC`);
  return rows;
};

exports.findDetail = async (id) => {
  const [rows] = await db.execute(
    `SELECT p.*, u.nama, u.kelas, u.username
       FROM pengajuan p JOIN users u ON u.id = p.siswa_id WHERE p.id = ?`, [id]);
  return rows[0] || null;
};

exports.countByStatus = async () => {
  const [rows] = await db.execute('SELECT status, COUNT(*) AS total FROM pengajuan GROUP BY status');
  return rows;
};

exports.updateByPetugas = async (id, status, pesan, catatan) => {
  await db.execute(
    'UPDATE pengajuan SET status = ?, pesan_siswa = ?, catatan_internal = ? WHERE id = ?',
    [status, pesan, catatan, id]);
};

exports.exportRows = async () => {
  const [rows] = await db.execute(
    `SELECT u.nama, u.kelas, p.alamat, p.status_tinggal, p.kondisi_hunian, p.kondisi_keluarga,
            p.kendala, p.tidak_ingin_menjawab, p.status, p.pesan_siswa, p.catatan_internal, p.updated_at
       FROM pengajuan p JOIN users u ON u.id = p.siswa_id ORDER BY u.kelas, u.nama`);
  return rows;
};