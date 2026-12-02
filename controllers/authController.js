const bcrypt = require('bcrypt');
const User = require('../models/userModel');
const Audit = require('../models/auditModel');

const home = (role) => (role === 'petugas' ? '/petugas/dashboard' : '/siswa/dashboard');

exports.showLogin = (req, res) => {
  if (req.session.user) return res.redirect(home(req.session.user.role));
  res.render('login', { title: 'Masuk', error: null });
};

exports.login = async (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  const user = await User.findByUsername(username);
  const ok = user && (await bcrypt.compare(password, user.password));

  if (!ok) {
    return res.status(401).render('login', { title: 'Masuk', error: 'Username atau kata sandi belum cocok. Coba lagi ya.' });
  }

  // regenerate = cegah session fixation
  req.session.regenerate(async (err) => {
    if (err) throw err;
    req.session.user = { id: user.id, nama: user.nama, kelas: user.kelas, role: user.role };
    await Audit.log(user.id, 'login');
    req.session.save(() => res.redirect(home(user.role)));
  });
};

exports.logout = async (req, res) => {
  if (req.session.user) await Audit.log(req.session.user.id, 'logout');
  req.session.destroy(() => res.redirect('/login'));
};

// ================= REGISTER =================
exports.showRegister = (req, res) => {
  if (req.session.user) return res.redirect(home(req.session.user.role));
  res.render('register', { title: 'Daftar', error: null, v: {}, perluKode: Boolean(process.env.REGISTER_CODE) });
};

exports.register = async (req, res) => {
  const perluKode = Boolean(process.env.REGISTER_CODE);
  const v = {
    username: String(req.body.username || '').trim().toLowerCase(),
    nama: String(req.body.nama || '').trim().replace(/\s+/g, ' '),
    kelas: String(req.body.kelas || '').trim(),
  };
  const password = String(req.body.password || '');
  const konfirmasi = String(req.body.konfirmasi || '');
  const kode = String(req.body.kode || '').trim();

  // Menampilkan form lagi beserta pesan; isian (kecuali password) tetap terisi
  const gagal = (pesan) => res.status(400).render('register', { title: 'Daftar', error: pesan, v, perluKode });

  if (perluKode && kode !== process.env.REGISTER_CODE) return gagal('Kode pendaftaran belum sesuai. Tanyakan ke petugas sekolah ya.');
  if (v.nama.length < 2 || v.nama.length > 100) return gagal('Nama lengkap diisi 2 sampai 100 karakter.');
  if (!/^[A-Za-z0-9 \-]{1,20}$/.test(v.kelas)) return gagal('Kelas diisi dengan huruf, angka, atau tanda minus (maksimal 20 karakter). Contoh: X-A');
  if (!/^[a-z0-9_.]{3,30}$/.test(v.username)) return gagal('Username 3 sampai 30 karakter: huruf kecil, angka, titik, atau garis bawah.');
  if (password.length < 8 || password.length > 72) return gagal('Kata sandi minimal 8 karakter (maksimal 72).');
  if (password.toLowerCase() === v.username) return gagal('Kata sandi jangan sama dengan username ya.');
  if (password !== konfirmasi) return gagal('Konfirmasi kata sandi belum sama.');

  let id;
  try {
    const hash = await bcrypt.hash(password, 10);
    // role DITULIS DI SERVER: tidak pernah dibaca dari form
    id = await User.create({ username: v.username, password: hash, nama: v.nama, kelas: v.kelas, role: 'siswa' });
    await Audit.log(id, 'register', 'Akun siswa baru');
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return gagal('Username itu sudah dipakai. Coba yang lain.');
    throw e;
  }

  // Langsung masuk: buat session baru (cegah session fixation), lalu ke dashboard siswa
  req.session.regenerate((err) => {
    if (err) return res.redirect('/login');
    req.session.user = { id, nama: v.nama, kelas: v.kelas, role: 'siswa' };
    req.session.flash = { type: 'ok', text: 'Akun berhasil dibuat. Selamat datang! 🌱' };
    req.session.save(() => res.redirect('/siswa/dashboard'));
  });
};

exports.home = home;