# Catatan kegagalan
## G-001 — Pemeriksaan tag dan daftar workflow
- Tanggal/waktu: 2026-12-18; jam tidak tercatat.
- Versi: 2d917e81dbd3b1911ab575c6b928509eed8bc7a3
- Metode/tujuan: GitHub fetch endpoint tags dan actions/workflows untuk inventarisasi.
- Pesan/bukti: INVALID_ARGUMENT, endpoint tidak diizinkan (HTTP 400) pada konektor.
- Akar sebab terverifikasi: permintaan ditolak oleh pembatasan endpoint konektor; bukan bukti tag/workflow tidak ada.
- Dugaan: akses alternatif mungkin tersedia, belum diuji.
- Solusi/hasil: tree dan file workflow dibaca langsung; tag belum terverifikasi.
- Jangan ulang endpoint sama tanpa perubahan akses/metode.
- Tindakan berikutnya: gunakan metode baca Git yang diizinkan saat migrasi dilanjutkan.
- Status: sebagian tertangani.

## G-002 — Repo tujuan tidak ditemukan
- Tanggal/waktu: 2026-12-18; jam tidak tercatat. Versi: belum diketahui.
- Metode/tujuan: get_repo untuk Sahabat-nabi-muhammad/menjadi_sahabat_nabi.
- Pesan/bukti: HTTP 404 Not Found.
- Akar sebab: belum diketahui; repo mungkin belum ada atau akses terbatas.
- Solusi/hasil: organisasi terdeteksi pada daftar akun instalasi; keanggotaan dan izin membuat repo belum terverifikasi.
- Jangan ulang tanpa perubahan akses atau kebutuhan. Langkah berikutnya: tunggu izin melanjutkan migrasi.
- Status: ditunda.
