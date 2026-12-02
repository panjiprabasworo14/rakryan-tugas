const express = require('express');
const session = require('express-session');
const path = require('path');
const routes = require('./routes');

if (!process.env.SESSION_SECRET) {
  console.warn('PERINGATAN: SESSION_SECRET belum diisi di .env');
}

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-only-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 2 }, // 2 jam
}));

// Variabel global untuk semua view
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  res.locals.STATUS = {
    menunggu: { label: 'Menunggu', cls: 'bg-white/5 text-zinc-400 border border-white/20 border-dashed' },
    diproses: { label: 'Diproses', cls: 'bg-white/15 text-zinc-100 border border-white/30' },
    selesai:  { label: 'Selesai',  cls: 'bg-zinc-100 text-zinc-900 border border-white' },
  };
  next();
});

app.use('/', routes);

app.use((req, res) => res.status(404).send('Halaman tidak ditemukan.'));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Terjadi kesalahan pada server.');
});

// const bcrypt = require('bcrypt')
// const hashed = await bcrypt.hash('dsad', 10)
// console.log(hashed)

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Berjalan di http://localhost:${PORT}`));