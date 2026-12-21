# Dokumentasi Pengujian Dua Akun — Wallet Buddy

## 1. Informasi Pengujian

| Keterangan | Detail |
|---|---|
| Nama aplikasi | Wallet Buddy |
| Tanggal pengujian | 21 Desember 2026 |
| Lingkungan pengujian | Local Development |
| Frontend | React, Vite, Bootstrap |
| Backend | PHP REST API |
| Database | MySQL |
| Metode pengujian | Manual Black Box Testing |
| Akun pengujian | Demo User One dan Demo User Two |

## 2. Tujuan Pengujian

Pengujian dilakukan untuk memastikan dua akun dapat menggunakan Wallet Buddy secara terpisah dan tidak dapat mengakses data milik akun lain.

Ruang lingkup pengujian:

- Login, logout, dan pemulihan sesi untuk kedua akun.
- CRUD wallet dan kategori pada masing-masing akun.
- Isolasi daftar wallet dan kategori.
- Penolakan akses lintas akun terhadap resource yang ID-nya diketahui.
- Perhitungan saldo setelah transaksi ditambah, diedit, dan dihapus.
- Penolakan akses akun kedua terhadap receipt milik akun pertama.

Pengujian ini berfokus pada persyaratan T3: setiap pengguna mengelola datanya sendiri dan data akun lain tidak terlihat.

## 3. Data Akun dan Data Awal

Data berikut berasal dari `seed.sql`.

| Data | Demo User One | Demo User Two |
|---|---|---|
| User ID | `1` | `2` |
| Nama | Demo User One | Demo User Two |
| Email | `demo1@financialtracker.test` | `demo2@financialtracker.test` |
| Wallet awal | Cash | BCA |
| Saldo awal wallet | Rp500.000 | Rp200.000 |
| Kategori Income | Gaji | Bonus |
| Kategori Expense | Belanja | Makanan |
| Transaksi Income | Rp500.000 | Rp50.000 |
| Transaksi Expense | Rp364.000 | Rp20.000 |
| Saldo akhir awal | **Rp636.000** | **Rp230.000** |

Rumus saldo:

`Saldo = Saldo Awal + Total Income - Total Expense`

Perhitungan Demo User One:

`Rp500.000 + Rp500.000 - Rp364.000 = Rp636.000`

Perhitungan Demo User Two:

`Rp200.000 + Rp50.000 - Rp20.000 = Rp230.000`

**Kredensial:** gunakan password demo yang disediakan bersama seed atau oleh tim. Jangan menuliskan password asli ke dokumen atau repository.

## 4. Persiapan Pengujian

Sebelum memulai:

1. Jalankan MySQL melalui XAMPP.
2. Pastikan database `financial_tracker` dan data `seed.sql` sudah tersedia.
3. Jalankan PHP API server pada port `8000`:

   ```powershell
   C:\xampp\php\php.exe -S 127.0.0.1:8000 -t api
   ```

4. Jalankan frontend pada terminal lain:

   ```powershell
   npm.cmd run dev
   ```

5. Buka `http://localhost:5173`.
6. Siapkan dua akun demo dan pastikan keduanya dapat login.
7. Siapkan Postman untuk menguji endpoint dan cookie/session jika diperlukan.
8. Siapkan dua browser profile atau gunakan logout sebelum berganti akun agar session tidak tertukar.

### Catatan pengujian

- Jangan menjalankan pengujian yang mengubah seed awal tanpa mencatat perubahan.
- Untuk tes edit dan hapus transaksi, gunakan transaksi sementara yang dibuat khusus untuk pengujian. Hapus transaksi sementara setelah selesai.
- Catat ID wallet, category, transaction, dan receipt yang dibuat selama pengujian.

## 5. Pengujian Login dan Sesi

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| A-01 | Login Demo User One | Buka aplikasi, masukkan email dan password Demo User One, lalu login. | Login berhasil dan dashboard menampilkan data Demo User One. | Login berhasil. Dashboard menampilkan **Demo User One** dengan saldo Rp636.000, income Rp500.000, expenses Rp364.000, dan wallet Cash. |  PASS|
| A-02 | Login Demo User Two | Logout dari akun pertama. Login menggunakan Demo User Two. | Login berhasil dan dashboard menampilkan data Demo User Two. | Logout dari akun 1 berhasil. Lalu, login dengan akun 2 berhasil. Dashboard menampilkan **Demo User Two** dengan saldo Rp230.000, income Rp50.000, expenses Rp20.000, dan wallet BCA. | PASS |
| A-03 | Sesi bertahan setelah refresh | Login sebagai Demo User One, refresh halaman. Ulangi untuk Demo User Two. | Sesi tetap aktif dan akun yang sama tetap digunakan. | Setelah halaman di-refresh, sesi Demo User Two tetap aktif. Dashboard dan data akun dimuat kembali dengan benar. | PASS |
| A-04 | Akses setelah logout | Logout, lalu coba membuka halaman dashboard atau endpoint yang membutuhkan autentikasi. | Pengguna diarahkan ke login atau API menolak request tanpa autentikasi (`401`). | Logout berhasil. Setelah mencoba mengakses kembali aplikasi tanpa login, sistem mengarahkan pengguna ke halaman login. Dashboard tidak dapat diakses tanpa autentikasi. | PASS |

## 6. Pengujian Isolasi Wallet

### 6.1 Pemeriksaan daftar wallet

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| W-01 | Daftar wallet Demo User One | Login sebagai Demo User One dan buka My Wallets. | Hanya wallet milik Demo User One yang terlihat, yaitu Cash dari seed dan wallet tambahan miliknya sendiri. BCA milik akun kedua tidak terlihat. | Demo User One hanya menampilkan wallet miliknya sendiri, yaitu Cash. Wallet BCA milik Demo User Two tidak ditampilkan pada daftar My Wallets. | PASS |
| W-02 | Daftar wallet Demo User Two | Logout, login sebagai Demo User Two, lalu buka My Wallets. | Hanya wallet milik Demo User Two yang terlihat, yaitu BCA dari seed dan wallet tambahan miliknya sendiri. Cash milik akun pertama tidak terlihat. | Demo User Two hanya menampilkan wallet miliknya sendiri, yaitu BCA. Wallet Cash milik Demo User One tidak ditampilkan pada daftar My Wallets. | PASS |

### 6.2 CRUD wallet

Lakukan skenario berikut pada masing-masing akun. Gunakan nama unik agar mudah dikenali, misalnya `Test Wallet A` untuk akun pertama dan `Test Wallet B` untuk akun kedua.

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| W-03 | Menambah wallet akun pertama | Login Demo User One. Tambahkan wallet `Test Wallet A`, tipe Cash, saldo awal Rp10.000. | Wallet muncul pada akun pertama dengan saldo awal Rp10.000. | Wallet `Test Wallet A` berhasil ditambahkan pada akun Demo User One dengan tipe Cash dan saldo awal Rp10.000. Wallet tampil pada daftar My Wallets akun tersebut. | PASS  |
| W-04 | Menambah wallet akun kedua | Login Demo User Two. Tambahkan wallet `Test Wallet B`, tipe E-wallet, saldo awal Rp20.000. | Wallet muncul pada akun kedua dengan saldo awal Rp20.000. | Wallet `Test Wallet B` berhasil ditambahkan pada akun Demo User Two dengan tipe E-wallet dan saldo awal Rp20.000. Wallet tampil pada daftar My Wallets akun tersebut. | PASS |
| W-05 | Mengubah wallet milik sendiri | Login ke akun pemilik wallet uji. Ubah nama atau saldo awal wallet uji, lalu simpan. | Perubahan tersimpan dan hanya terlihat pada akun pemilik. | Wallet `Test Wallet B` berhasil diedit. Nama wallet berubah menjadi `Test Wallet B Updated` dan perubahan tampil pada daftar My Wallets akun Demo User Two. | PASS |
| W-06 | Menghapus wallet milik sendiri | Hapus wallet uji yang belum digunakan transaksi. | Wallet uji terhapus dari akun pemilik dan tidak memengaruhi wallet akun lain. | Wallet `Test Wallet B Updated` berhasil dihapus dari akun Demo User Two. Wallet tersebut tidak lagi muncul pada daftar My Wallets. | PASS |

## 7. Pengujian Isolasi Kategori

### 7.1 Pemeriksaan daftar kategori

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| C-01 | Daftar kategori Demo User One | Login sebagai Demo User One dan buka Categories. | Kategori Gaji dan Belanja terlihat. Kategori Bonus dan Makanan milik akun kedua tidak terlihat. | Demo User One hanya menampilkan kategori miliknya sendiri, yaitu Gaji dan Belanja. Kategori milik Demo User Two tidak ditampilkan. | PASS |
| C-02 | Daftar kategori Demo User Two | Login sebagai Demo User Two dan buka Categories. | Kategori Bonus dan Makanan terlihat. Kategori milik akun pertama tidak terlihat. | Demo User Two hanya menampilkan kategori miliknya sendiri, yaitu Bonus dan Makanan. Kategori milik Demo User One tidak ditampilkan. | PASS |

### 7.2 CRUD kategori

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| C-03 | Menambah kategori akun pertama | Login Demo User One. Tambahkan kategori Expense bernama `Test Category A`. | Kategori muncul pada akun pertama. | Kategori `Test Category A` berhasil ditambahkan pada akun Demo User One dan tampil pada daftar Categories akun tersebut. | PASS |
| C-04 | Menambah kategori akun kedua | Login Demo User Two. Tambahkan kategori Expense bernama `Test Category B`. | Kategori muncul pada akun kedua. | Kategori `Test Category B` berhasil ditambahkan pada akun Demo User Two dan tampil pada daftar Categories akun tersebut. | PASS |
| C-05 | Mengubah kategori milik sendiri | Login ke akun pemilik kategori uji. Ubah nama kategori, lalu simpan. | Perubahan tersimpan hanya pada akun pemilik. | Kategori `Test Category B` berhasil diedit. Nama kategori berubah menjadi `Test Category B Updated` dan perubahan tampil pada daftar Categories akun Demo User Two. | PASS |
| C-06 | Menghapus kategori yang tidak digunakan | Hapus kategori uji yang belum dipakai transaksi. | Kategori terhapus dari akun pemilik. | Kategori `Test Category B` Updated berhasil dihapus dari akun Demo User Two. Kategori tersebut tidak lagi muncul pada daftar Categories. | PASS |
| C-07 | Mencegah penghapusan kategori terpakai | Coba hapus kategori seed yang sudah digunakan transaksi, misalnya Belanja milik akun pertama atau Makanan milik akun kedua. | Penghapusan ditolak dan riwayat transaksi tetap utuh. API diharapkan mengembalikan `409 Conflict`. | Sistem menolak penghapusan kategori `Belanja` karena kategori tersebut masih digunakan oleh transaksi. Kategori tetap tersedia pada daftar Categories. | PASS |

## 8. Pengujian Akses Lintas Akun

Pengujian ini penting karena menyembunyikan data pada tampilan saja belum cukup. API juga harus memeriksa pemilik data.

Gunakan ID resource yang benar-benar tercatat dari akun pemilik. Jalankan request setelah login menggunakan akun yang berbeda.

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| X-01 | Membaca wallet akun lain | Catat ID wallet Demo User One. Login Demo User Two, lalu coba akses resource tersebut melalui endpoint wallet dengan ID itu. | Data wallet tidak dikembalikan. API menolak akses, umumnya `404 Not Found`. | Demo User Two tidak dapat melihat wallet Cash milik Demo User One. API hanya mengembalikan daftar wallet yang dimiliki oleh akun yang sedang login. | PASS |
| X-02 | Mengubah wallet akun lain | Login Demo User Two dan kirim request update menggunakan ID wallet Demo User One. | Wallet akun pertama tidak berubah dan API menolak request. | Demo User Two tidak dapat mengubah wallet Cash milik Demo User One melalui API. Sistem menolak permintaan dengan respons `404 Not Found` dan data wallet milik Demo User One tetap tidak berubah. | PASS |
| X-03 | Menghapus wallet akun lain | Login Demo User Two dan kirim request delete menggunakan ID wallet Demo User One. | Wallet akun pertama tetap ada dan API menolak request. | Demo User Two tidak dapat menghapus wallet Cash milik Demo User One melalui API. Sistem menolak permintaan penghapusan dan wallet tersebut tetap tersedia pada akun Demo User One. | PASS |
| X-04 | Mengubah kategori akun lain | Login Demo User Two dan kirim request update menggunakan ID kategori Demo User One. | Kategori akun pertama tidak berubah dan API menolak request. | Demo User Two tidak dapat mengubah kategori Belanja milik Demo User One melalui API. Sistem menolak permintaan dengan respons `404 Not Found` dan kategori tetap tidak berubah. | PASS |
| X-05 | Menghapus kategori akun lain | Login Demo User Two dan kirim request delete menggunakan ID kategori Demo User One. | Kategori akun pertama tetap ada dan API menolak request. | Demo User Two tidak dapat menghapus kategori Belanja milik Demo User One melalui API. Permintaan penghapusan ditolak dan kategori tetap tersedia pada akun Demo User One. | PASS |
| X-06 | Menggunakan wallet akun lain pada transaksi | Login Demo User Two. Coba membuat transaksi dengan `wallet_id` milik Demo User One. | Transaksi ditolak; tidak ada transaksi baru atau perubahan saldo pada kedua akun. | Demo User Two tidak dapat membuat transaksi menggunakan wallet Cash milik Demo User One. API menolak transaksi dan tidak ada transaksi baru maupun perubahan saldo pada kedua akun. | PASS |
| X-07 | Menggunakan kategori akun lain pada transaksi | Login Demo User Two. Coba membuat transaksi dengan `category_id` milik Demo User One. | Transaksi ditolak; tidak ada transaksi baru atau perubahan saldo. | Demo User Two tidak dapat membuat transaksi menggunakan kategori Belanja milik Demo User One. API menolak transaksi dan tidak ada transaksi baru maupun perubahan saldo. | PASS |

## 9. Pengujian Saldo Setelah Edit dan Hapus Transaksi

Gunakan Demo User One dan wallet Cash. Saldo awal seed sebelum pengujian adalah Rp636.000.

Buat satu transaksi Expense sementara sebesar Rp20.000 pada tanggal pengujian. Gunakan kategori Belanja dan catat ID transaksi.

| Tahap | Aktivitas | Perhitungan | Saldo yang Diharapkan |
|---|---|---|---|
| 1 | Saldo awal Demo User One | Saldo seed | Rp636.000 |
| 2 | Tambah Expense sementara Rp20.000 | Rp636.000 - Rp20.000 | Rp616.000 |
| 3 | Edit Expense menjadi Rp10.000 | Rp636.000 - Rp10.000 | Rp626.000 |
| 4 | Hapus Expense sementara | Kembali ke saldo seed | Rp636.000 |

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| B-01 | Saldo setelah tambah transaksi | Tambahkan Expense sementara Rp20.000 pada Cash akun pertama. | Saldo berubah dari Rp636.000 menjadi Rp616.000. | Setelah transaksi Expense sebesar Rp20.000 ditambahkan, saldo Demo User One berubah dari Rp636.000 menjadi Rp616.000. | PASS |
| B-02 | Saldo setelah edit transaksi | Edit transaksi sementara dari Rp20.000 menjadi Rp10.000. | Saldo berubah menjadi Rp626.000. | Setelah nominal transaksi Expense diubah dari Rp20.000 menjadi Rp10.000, saldo Demo User One berubah menjadi Rp626.000. | PASS |
| B-03 | Saldo setelah hapus transaksi | Hapus transaksi sementara tersebut. | Saldo kembali menjadi Rp636.000. | Setelah transaksi Expense sementara dihapus, saldo Demo User One kembali menjadi Rp636.000. | PASS |
| B-04 | Saldo akun kedua tidak berubah | Periksa Demo User Two setelah operasi transaksi pada akun pertama. | Total Balance akun kedua tetap Rp230.000. | Setelah transaksi pada akun Demo User One ditambah, diedit, dan dihapus, Total Balance Demo User Two tetap Rp230.000. | PASS |

Setelah tes selesai, pastikan transaksi sementara sudah terhapus. Saldo akun pertama dan kedua harus kembali ke nilai awal seed.

## 10. Pengujian Isolasi Receipt

### Persiapan

1. Login sebagai Demo User One.
2. Buat transaksi Expense sementara pada wallet Cash.
3. Unggah receipt JPG atau PNG dengan ukuran maksimal 2 MB.
4. Simpan transaksi dan receipt.
5. Catat `transaction_id` transaksi tersebut.
6. Pastikan receipt dapat dibuka kembali ketika masih login sebagai Demo User One.

### Skenario pengujian

Pastikan receipt dapat dibuka oleh Demo User One pada langkah persiapan di atas. Pengujian inti di bawah ini memeriksa bahwa akun kedua tidak dapat membacanya.

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| R-01 | Akun kedua membaca receipt akun pertama | Logout Demo User One. Login Demo User Two. Akses `GET /receipt.php?transaction_id=1`. | API menolak akses. Diharapkan `404 Not Found`; gambar receipt tidak dikirim ke akun kedua. | Demo User Two tidak dapat mengakses receipt milik Demo User One. API menolak permintaan dan gambar receipt tidak dikirim ke akun kedua. Receipt tetap dapat diakses oleh akun pemilik. | PASS |

Setelah pengujian, login kembali sebagai Demo User One, pastikan receipt masih dapat dibuka, lalu hapus transaksi sementara beserta receipt melalui alur aplikasi yang benar.

## 11. Rekapitulasi Hasil Pengujian

Rekapitulasi berikut mencakup seluruh 29 skenario pengujian yang telah dijalankan.

| Kelompok Pengujian | Jumlah Skenario | PASS | FAIL |
|---|---|---|---|
| Login dan sesi | 4 | 4 | 0 |
| Isolasi dan CRUD Wallet | 6 | 6 | 0 |
| Isolasi dan CRUD Category | 7 | 7 | 0 |
| Akses lintas akun | 7 | 7 | 0 |
| Saldo setelah edit dan hapus transaksi | 4 | 4 | 0 |
| Isolasi Receipt | 1 | 1 | 0 |
| **Total** | **29** | **29** | **0** |

Seluruh skenario pada dokumentasi ini telah dijalankan dan dinyatakan PASS.

## 12. Pengujian Ulang dan Perbaikan

Jika ditemukan skenario FAIL:

1. Catat ID skenario dan kondisi yang menyebabkan kegagalan.
2. Catat response API dan pesan error yang relevan.
3. Catat perbaikan yang dilakukan dan file yang diubah.
4. Jalankan ulang skenario yang gagal.
5. Jalankan ulang skenario terkait untuk memastikan perbaikan tidak merusak fitur lain.

| ID Skenario | Masalah yang Ditemukan | Perbaikan | Hasil Pengujian Ulang | Status Akhir |
|---|---|---|---|---|
| - | Tidak ditemukan skenario FAIL. | Tidak diperlukan perbaikan. | Seluruh skenario pengujian memperoleh hasil PASS. | PASS |

Tidak ditemukan skenario FAIL selama pengujian. Oleh karena itu, tidak ada perbaikan dan pengujian ulang yang diperlukan.

## 13. Kesimpulan

Pengujian terhadap Wallet Buddy telah dilakukan menggunakan dua akun demo, yaitu Demo User One dan Demo User Two. Seluruh 29 skenario pengujian memperoleh status PASS.

Hasil pengujian menunjukkan bahwa login dan sesi berjalan sesuai harapan, data wallet dan kategori terisolasi berdasarkan akun pemilik, serta API menolak akses lintas akun terhadap wallet, kategori, transaksi, dan receipt. Perhitungan saldo setelah transaksi ditambahkan, diedit, dan dihapus juga berjalan sesuai nilai yang diharapkan.

Dengan hasil tersebut, fitur pengelolaan data dua akun dan perlindungan akses antarakun pada ruang lingkup pengujian ini telah memenuhi skenario yang diuji.
