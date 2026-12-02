CREATE DATABASE IF NOT EXISTS pendataan_siswa CHARACTER SET utf8mb4;
USE pendataan_siswa;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  nama VARCHAR(100) NOT NULL,
  kelas VARCHAR(20) NULL,
  role ENUM('siswa','petugas') NOT NULL DEFAULT 'siswa'
);

CREATE TABLE IF NOT EXISTS pengajuan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  siswa_id INT NOT NULL UNIQUE,
  alamat TEXT NULL,
  status_tinggal VARCHAR(60) NULL,
  kondisi_hunian VARCHAR(60) NULL,
  kondisi_keluarga VARCHAR(60) NULL,
  kendala TEXT NULL,
  foto VARCHAR(255) NULL,
  tidak_ingin_menjawab TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('menunggu','diproses','selesai') NOT NULL DEFAULT 'menunggu',
  pesan_siswa TEXT NULL,
  catatan_internal TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (siswa_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  aksi VARCHAR(60) NOT NULL,
  detail VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);