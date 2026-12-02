const bcrypt = require('bcrypt');
const db = require('./config/db');

(async () => {
  const users = [
    ['petugas1', 'petugas123', 'Bu Rina (BK)', null, 'petugas'],
    ['siswa1', 'siswa123', 'Andi Pratama', 'X-A', 'siswa'],
    ['siswa2', 'siswa123', 'Sari Lestari', 'X-B', 'siswa'],
    ['siswa3', 'siswa123', 'Budi Santoso', 'X-C', 'siswa'],
    ['panji', 'siswa123', 'Panji Sukoharjo', 'X-C', 'siswa'],
    ['islakhul','petugas123','Muhammad Islakhul H', null, 'petugas']

  ];

  for (const [u, p, nama, kelas, role] of users) {
    const hash = await bcrypt.hash(p, 10);
    const [r] = await db.execute(
      `INSERT INTO users (username, password, nama, kelas, role) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE password = VALUES(password), nama = VALUES(nama),
                               kelas = VALUES(kelas), role = VALUES(role)`,
      [u, hash, nama, kelas, role]);
    console.log(r.affectedRows === 1 ? `+ dibuat      : ${u}` : `~ diperbarui  : ${u}`);
  }
  process.exit(0);
})().catch((e) => { console.error('Gagal:', e.message); process.exit(1); });