const db = require('../config/db');

exports.findByUsername = async (username) => {
  const [rows] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);
  return rows[0] || null;
};

// Membuat akun baru, mengembalikan id-nya
exports.create = async ({ username, password, nama, kelas, role }) => {
  const [r] = await db.execute(
    'INSERT INTO users (username, password, nama, kelas, role) VALUES (?, ?, ?, ?, ?)',
    [username, password, nama, kelas, role]);
  return r.insertId;
};