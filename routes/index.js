const router = require('express').Router();
const { requireRole, requireLogin } = require('../middleware/auth');
const { uploadFoto } = require('../middleware/upload');
const auth = require('../controllers/authController');
const siswa = require('../controllers/siswaController');
const petugas = require('../controllers/petugasController');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.get('/', (req, res) =>
  res.redirect(req.session.user ? auth.home(req.session.user.role) : '/login'));

router.get('/login', auth.showLogin);
router.post('/login', wrap(auth.login));
router.get('/register', auth.showRegister);
router.post('/register', wrap(auth.register));
router.post('/logout', wrap(auth.logout));

router.get('/siswa/dashboard', requireRole('siswa'), wrap(siswa.dashboard));
router.post('/siswa/dashboard', requireRole('siswa'), uploadFoto, wrap(siswa.simpan));

router.get('/foto/:id', requireLogin, wrap(siswa.foto));

router.get('/petugas/dashboard', requireRole('petugas'), wrap(petugas.dashboard));
router.get('/petugas/export', requireRole('petugas'), wrap(petugas.exportCsv));
router.get('/petugas/pengajuan/:id/word', requireRole('petugas'), wrap(petugas.exportWord));
router.post('/petugas/pengajuan/:id', requireRole('petugas'), wrap(petugas.update));

module.exports = router;