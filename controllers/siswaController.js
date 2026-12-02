const path = require('path');
const P = require('../models/pengajuanModel');
const Audit = require('../models/auditModel');
const opt = require('../config/options');
const { UPLOAD_DIR, hapusFile, isGambarAsli } = require('../middleware/upload');

exports.dashboard = async (req, res) => {
  const data = (await P.findBySiswa(req.session.user.id)) || {};
  res.render('siswa', { title: 'Dashboard Siswa', d: data, opt });
};

exports.simpan = async (req, res) => {
  const b = req.body; // diisi multer karena form bertipe multipart
  const userId = req.session.user.id;
  const skip = b.tidak_ingin_menjawab === '1';
  const pick = (val, list) => (list.includes(val) ? val : null); // whitelist
  const text = (val, max) => (String(val || '').trim().slice(0, max) || null);

  const data = skip
    ? { alamat: null, status_tinggal: null, kondisi_hunian: null, kondisi_keluarga: null, kendala: null, tidak_ingin_menjawab: 1 }
    : {
        alamat: text(b.alamat, 500),
        status_tinggal: pick(b.status_tinggal, opt.STATUS_TINGGAL),
        kondisi_hunian: pick(b.kondisi_hunian, opt.KONDISI_HUNIAN),
        kondisi_keluarga: pick(b.kondisi_keluarga, opt.KONDISI_KELUARGA),
        kendala: text(b.kendala, 1500),
        tidak_ingin_menjawab: 0,
      };

  const fotoLama = await P.getFotoBySiswa(userId); // ambil sebelum upsert
  await P.upsert(userId, data);                    // membuat baris jika siswa baru

  // ----- Foto -----
  let file = req.file || null;
  let pesan = 'Terima kasih sudah berbagi. Datamu sudah tersimpan 💙';
  let tipe = 'ok';

  if (file && !isGambarAsli(file)) {               // cek isi file, bukan hanya ekstensinya
    hapusFile(file.filename);
    file = null;
    pesan = 'Data tersimpan, tetapi fotonya ditolak karena bukan gambar yang valid.';
    tipe = 'err';
  }

  if (skip) {                                      // memilih tidak menjawab: foto ikut dihapus
    if (file) hapusFile(file.filename);
    hapusFile(fotoLama);
    await P.setFoto(userId, null);
  } else if (file) {                               // foto baru menggantikan yang lama
    hapusFile(fotoLama);
    await P.setFoto(userId, file.filename);
  } else if (b.hapus_foto === '1') {               // siswa mencentang "Hapus foto ini"
    hapusFile(fotoLama);
    await P.setFoto(userId, null);
  }

  await Audit.log(userId, 'siswa_simpan', file ? 'Siswa memperbarui data dan foto' : 'Siswa memperbarui data kondisi');
  req.session.flash = { type: tipe, text: pesan };
  res.redirect('/siswa/dashboard');
};

// Menyajikan foto: hanya pemilik (siswa) atau petugas yang boleh melihat
exports.foto = async (req, res) => {
  const id = Number(req.params.id);
  const row = Number.isInteger(id) && id > 0 ? await P.findFotoById(id) : null;
  if (!row || !row.foto) return res.status(404).send('Foto tidak ditemukan.');

  const u = req.session.user;
  if (u.role === 'siswa' && row.siswa_id !== u.id) return res.status(403).send('Akses ditolak.');

  res.setHeader('Cache-Control', 'private, no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(path.join(UPLOAD_DIR, path.basename(row.foto)));
};