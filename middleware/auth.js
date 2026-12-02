// Harus sudah login (peran apa saja)
exports.requireLogin = (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  next();
};

// Harus login dan perannya sesuai
exports.requireRole = (role) => (req, res, next) => {
  if (!req.session.user) return res.redirect('/login');
  if (req.session.user.role !== role) {
    return res.status(403).send('Akses ditolak: halaman ini bukan untuk peran Anda.');
  }
  next();
};