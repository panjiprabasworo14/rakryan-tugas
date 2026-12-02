const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

// Folder penyimpanan di akar proyek (dibuat otomatis jika belum ada)
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Jenis gambar yang diizinkan beserta ekstensinya
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Nama acak: nama asli dari pengguna tidak dipakai sama sekali
  filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + EXT[file.mimetype]),
});

const uploader = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 }, // maksimal 2 MB, 1 file
  fileFilter: (req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new Error('TIPE'))),
}).single('foto'); // 'foto' = atribut name pada <input type="file">

// Pembungkus: jika upload gagal, tampilkan pesan ramah lalu kembali ke form
exports.uploadFoto = (req, res, next) => {
  uploader(req, res, (err) => {
    if (!err) return next();
    const pesan = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran foto maksimal 2 MB.'
      : err.message === 'TIPE' ? 'Format foto harus JPG, PNG, atau WebP.'
      : 'Foto gagal diunggah. Coba lagi ya.';
    req.session.flash = { type: 'err', text: pesan + ' Isian lain belum tersimpan.' };
    res.redirect('/siswa/dashboard');
  });
};

// Hapus file dari disk (aman dipanggil dengan nilai kosong)
exports.hapusFile = (nama) => {
  if (!nama) return;
  fs.unlink(path.join(UPLOAD_DIR, path.basename(nama)), () => {});
};

// Cek byte awal file: apakah isinya benar-benar JPG, PNG, atau WebP
exports.isGambarAsli = (file) => {
  const b = Buffer.alloc(12);
  const fd = fs.openSync(file.path, 'r');
  fs.readSync(fd, b, 0, 12, 0);
  fs.closeSync(fd);
  if (file.mimetype === 'image/jpeg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (file.mimetype === 'image/png') return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (file.mimetype === 'image/webp') return b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP';
  return false;
};

exports.UPLOAD_DIR = UPLOAD_DIR;