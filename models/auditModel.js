const db = require('../config/db');

exports.log = (userId, aksi, detail = null) =>
  db.execute('INSERT INTO audit_log (user_id, aksi, detail) VALUES (?, ?, ?)', [userId, aksi, detail]);

exports.latest = async () => {
  const [rows] = await db.execute(
    `SELECT a.aksi, a.detail, a.created_at, u.nama, u.role
       FROM audit_log a JOIN users u ON u.id = a.user_id
      ORDER BY a.id DESC LIMIT 30`);
  return rows;
};