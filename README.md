# Sahabat Nabiku

Aplikasi bacaan keluarga berbasis Vite + PDF.js + Capacitor Android.

## Isi dan fitur
- Beranda ramah anak dengan progres membaca.
- Daftar 15 kisah lengkap dengan rentang halaman dan penanda "selesai dibaca".
- Pembaca PDF per halaman, tombol sebelumnya/berikutnya, zoom.
- Penanda halaman, simpan halaman terakhir, tema gelap.
- Fitur pencerita: aplikasi membacakan kisah dari halaman yang sedang dibuka, pindah halaman otomatis sampai kisah selesai (suara Text-to-Speech Android bahasa Indonesia), dengan 3 pilihan kecepatan.
- Target membaca harian.
- Penanda halaman ganda (bisa dibuka dari beranda), geser untuk ganti halaman, zoom 3 tingkat.
- Target harian per tanggal dengan hitungan hari beruntun.
- Tombol Kembali Android berfungsi (via @capacitor/app); aplikasi berjalan sepenuhnya offline.
- APK Android dibuat otomatis melalui GitHub Actions.

## Berkas buku
Buku lengkap (237 halaman, 15 kisah) dipecah menjadi `www/buku-1.pdf` (hal. 1–118) dan `www/buku-2.pdf` (hal. 119–237) agar muat di batas unggah web GitHub (25 MB per file). Halaman awal tiap kisah ada di array `chapters` di `src/main.js`; ubah di sana bila PDF diganti.

PDF menyatakan seluruh isi, narasi, dan desain dilindungi hak cipta serta melarang penyebarluasan atau penggunaan komersial tanpa izin tertulis tim kenalinabimu.id. **Gunakan APK ini hanya untuk pribadi. Jangan menerbitkan atau membagikan APK yang memuat PDF ini kepada publik sebelum memperoleh izin tertulis dari pemegang hak cipta.**

## Cara build APK lewat HP Android + GitHub
1. Ekstrak ZIP ini.
2. Buat repository GitHub baru, misalnya `sahabat-nabiku`.
3. Upload semua isi folder project (bukan folder pembungkusnya) ke repository.
4. Buka tab **Actions** dan pilih workflow **Build Sahabat Nabiku APK**.
5. Tekan **Run workflow**. Tunggu sampai status hijau.
6. Buka hasil workflow, gulir ke bagian **Artifacts**, lalu unduh `Sahabat-Nabiku-APK`.
7. Ekstrak file artifact ZIP dan pasang `Sahabat-Nabiku.apk` di Android.

## Menjalankan lokal (opsional)
```bash
npm install
npm run dev
```

## Mengganti PDF
Ganti `www/buku-1.pdf` dan `www/buku-2.pdf`, lalu sesuaikan `PARTS` dan `chapters` di `src/main.js`.

## Dokumentasi proyek dan panduan AI
- [Aturan kerja AI](AGENTS.md)
- [Peta dokumentasi](CATATAN-UTAMA.md)
- [Status terkini](catatan/01-status-terkini.md)
