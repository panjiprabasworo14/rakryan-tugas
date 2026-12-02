# Pendataan Kondisi dan Dukungan Siswa

Aplikasi web (Node.js, Express, EJS, MySQL, Tailwind CSS) untuk mendata kondisi siswa
dan memberi dukungan. Peran: siswa dan petugas.

## Cara menjalankan
1. Nyalakan MySQL (Laragon), lalu impor `schema.sql`.
2. Salin `.env.example` menjadi `.env` dan isi nilainya.
3. `npm install`
4. `npm run seed` (membuat akun contoh)
5. `npm start`, lalu buka http://localhost:3000

Butuh Node.js 20.6 atau lebih baru.

## Fitur
- Login berbasis session, password di-hash bcrypt, role dicek di server
- Form kondisi siswa dengan opsi "belum ingin menjawab"
- Dashboard petugas: statistik, tindak lanjut, catatan internal, audit log
- Ekspor CSV, Word, dan PNG