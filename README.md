# Lilis Buah (Next.js + Prisma + SQLite)
npm install
npx prisma db push
npm run setup
npm run dev     -> buka http://localhost:3005
Jika tampilan aneh / error hydration: hentikan server, jalankan  npm run clean  lalu  npm run dev
Login pembeli & admin satu halaman: /masuk  (admin: username dan password di .env: ADMIN_USER dan ADMIN_PASSWORD, bawaan admin / admin123)
Pembayaran: atur QRIS (upload, ganti, hapus gambar barcode), Transfer Bank (no. rekening), dan COD di /admin/pembayaran
Update dari versi lama: jalankan  npx prisma db push  sekali lagi (menambah kolom/tabel pembayaran)

## Keamanan & anti pesanan fiktif
Update dari versi sebelumnya: jalankan  npx prisma db push  (menambah tabel Otp, RateLimit, Blocked dan kolom pesanan baru), lalu atur .env sesuai .env.example.
- Checkout wajib verifikasi nomor HP: pembeli menerima kode 6 digit lewat WhatsApp (provider Fonnte, atur OTP_PROVIDER dan FONNTE_TOKEN). Lokal: OTP_PROVIDER=console, kode muncul di terminal dan di halaman checkout.
- Pembatasan laju per IP / nomor HP, batas pesanan belum dibayar, batas COD, voucher sekali pakai per nomor, kolom jebakan bot, dan token waktu form.
- Pesanan transfer/QRIS tanpa bukti bayar dibatalkan otomatis setelah 24 jam (stok kembali). Admin tidak bisa memproses pesanan sebelum ada bukti bayar.
- Login admin memakai cookie bertanda tangan (berlaku 12 jam), bukan password mentah, dan dibatasi percobaannya. Setelah update, admin perlu login ulang.
- Admin bisa memblokir nomor HP / IP di  /admin/keamanan

## Struk pembayaran
Update dari versi sebelumnya: jalankan  npx prisma db push  (menambah kolom receiptAt pada pesanan).
- Admin: di dashboard (tabel Pesanan terbaru) kolom "Struk" punya tombol "Cetak struk" untuk pesanan yang sudah dibayar / diproses. Di halaman struk, klik "Cetak struk" (cocok untuk printer thermal 80mm maupun A4) dan "Terbitkan ke akun pelanggan" agar pelanggan bisa melihatnya sendiri. Struk bisa ditarik lagi kapan saja.
- Pelanggan: di halaman Akun saya, pesanan yang struknya sudah diterbitkan menampilkan tombol "Lihat & cetak struk pembayaran". Pesanan tamu (tanpa akun) tidak punya akun penerima, jadi cetak dan berikan langsung.
- Footer disembunyikan di halaman Promo, Cek pesanan, dan Keranjang.

## Verifikasi nomor HP manual (bawaan)
Atur di .env:  OTP_PROVIDER="manual"  lalu restart server (tidak perlu db push, memakai tabel Otp yang sudah ada).
1. Pelanggan mengisi No. HP di checkout dan menekan "Minta kode".
2. Di dashboard admin muncul panel "Permintaan kode verifikasi HP" (lencana angka di menu Dashboard, judul tab berubah, panel menyegarkan diri tiap 7 detik).
3. Admin menekan "Buat kode", lalu "Kirim lewat WhatsApp" (membuka chat WA admin ke nomor pelanggan dengan pesan terisi) dan menekan kirim.
4. Pelanggan memasukkan kode 6 digit di checkout. Kode berlaku 15 menit; kode asli tidak disimpan, hanya hash-nya.
Pilihan lain: OTP_PROVIDER="fonnte" (otomatis), "console" (lokal), "off".

Nomor yang sudah diverifikasi diingat 1 tahun di browser pelanggan (hingga 5 nomor), jadi checkout berikutnya dengan nomor yang sama tidak meminta kode lagi. Pelanggan yang login di perangkat lain juga langsung terverifikasi bila nomor akunnya sama dengan nomor yang pernah diverifikasi di pesanannya. Nomor baru, browser baru (untuk tamu), atau cookie yang dihapus tetap perlu verifikasi sekali.

Nomor yang sudah meminta kode verifikasi tidak bisa meminta lagi selama 5 menit. Kalau pelanggan kembali ke keranjang dalam 5 menit, kolom kode langsung tampil dan tombol minta ulang menghitung mundur.

Metode QRIS kini punya nomor telepon e-wallet (nama e-wallet dan atas nama opsional), diatur di /admin/pembayaran dan tampil di halaman pesanan pelanggan di bawah barcode. Memakai kolom yang sudah ada, jadi tidak perlu db push.

Gambar barcode QRIS bersifat opsional: QRIS tampil di checkout bila ada gambar barcode ATAU nomor e-wallet.

## Tampilan responsif
Seluruh halaman toko dan admin disesuaikan untuk tablet (<= 900px) dan HP (<= 720px, <= 360px). Di HP: navbar dua baris (logo + akun, lalu menu ikon), katalog 2 kolom dengan kategori yang bisa digeser, keranjang berbentuk kartu per item, notifikasi keranjang di bawah layar, dan dashboard admin 2 kolom dengan tabel yang bisa digeser ke samping. Tombol dibesarkan untuk layar sentuh.
