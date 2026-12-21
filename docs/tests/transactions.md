# Dokumentasi Pengujian Fitur Wallet Buddy

## 1. Informasi Pengujian

| Keterangan | Detail |
|---|---|
| Nama aplikasi | Wallet Buddy |
| Tanggal pengujian | 21 Desember 2026 |
| Lingkungan pengujian | Local Development |
| Frontend | React, Vite, dan Bootstrap |
| Backend | PHP REST API |
| Database | MySQL |
| Akun pengujian | Demo User One |
| Metode pengujian | Manual Black Box Testing |

## 2. Tujuan Pengujian

Pengujian ini dilakukan untuk memastikan fitur-fitur Wallet Buddy
berjalan sesuai dengan fungsi yang direncanakan.

Beberapa fitur yang diuji meliputi:

- Menambah, mengubah, dan menghapus wallet.
- Menambah, mengubah, dan menghapus kategori.
- Mengelola transaksi Income dan Expense.
- Memvalidasi input transaksi.
- Mengunggah, mengganti, dan menghapus receipt.
- Menggunakan Filters pada Transaction History.
- Memastikan perhitungan saldo sudah benar.
- Memastikan data pada setiap halaman saling terhubung.
- Menampilkan ringkasan keuangan dan grafik pengeluaran.

Pengujian menggunakan metode Black Box Testing, yaitu menguji aplikasi secara langsung dengan memberikan input dan memeriksa apakah hasilnya sudah sesuai dengan yang diharapkan.

## 3. Persiapan Pengujian

Sebelum memulai pengujian, beberapa hal perlu dipastikan:

1. MySQL sudah berjalan melalui XAMPP.
2. Database `financial_tracker` sudah tersedia.
3. PHP REST API berjalan pada port 8000.
4. Frontend React berjalan pada port 5173.
5. Pengguna sudah login menggunakan akun demo.

Aplikasi diakses melalui http://localhost:5173.

## 4. Pengujian Wallets

Pengujian pada halaman Wallets dilakukan untuk memastikan pengguna dapat menambah, mengubah, dan menghapus wallet.

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| W-01 | Menambahkan wallet | Klik Add Wallet, masukkan nama OVO, pilih E-wallet, isi saldo awal Rp0, lalu simpan | OVO muncul dengan saldo Rp0 | OVO berhasil ditambahkan dengan saldo Rp0 | PASS |
| W-02 | Mengubah saldo awal | Klik Edit pada OVO, ubah saldo awal menjadi Rp200, lalu simpan | Saldo berubah menjadi Rp200 | Saldo OVO menjadi Rp200 | PASS |
| W-03 | Mengubah nama wallet | Klik Edit, ubah nama wallet, lalu simpan | Nama wallet berubah sesuai input | Nama wallet berhasil diubah | PASS |
| W-04 | Menghapus wallet | Klik Delete pada wallet yang tidak digunakan dalam transaksi, lalu konfirmasi | Wallet tidak lagi muncul pada daftar | Wallet berhasil dihapus | PASS |

### Hasil Pengujian

Semua pengujian pada fitur Wallets berhasil. Wallet dapat ditambah, diubah, dan dihapus. Perubahan data juga muncul pada bagian My Wallets di halaman Overview.

## 5. Pengujian Categories

Pengujian ini dilakukan untuk memastikan kategori Income dan Expense dapat dikelola dan digunakan saat menambahkan transaksi.

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| C-01 | Menambahkan kategori Expense | Klik Add Category, masukkan nama Food, pilih Expense, lalu simpan | Food muncul pada daftar Expenses | Food berhasil ditambahkan | PASS |
| C-02 | Menambahkan kategori Income | Klik Add Category, masukkan nama Income, pilih Income, lalu simpan | Income muncul pada daftar Income | Income berhasil ditambahkan | PASS |
| C-03 | Memilih kategori sesuai jenis transaksi | Buka Add Transaction, lalu ganti Transaction Type antara Expense dan Income | Pilihan Category mengikuti jenis transaksi | Kategori yang muncul sudah sesuai dengan Transaction Type | PASS |
| C-04 | Mengubah kategori | Klik Edit, ubah nama kategori, lalu simpan | Nama kategori berubah | Nama kategori berhasil diubah | PASS |
| C-05 | Menghapus kategori | Klik Delete pada kategori yang tidak digunakan dalam transaksi, lalu konfirmasi | Kategori tidak lagi muncul pada daftar | Kategori berhasil dihapus | PASS |

### Hasil Pengujian

Kategori berhasil ditambah, diubah, dan dihapus. Pilihan Category pada Add Transaction juga sudah menyesuaikan jenis transaksi yang dipilih, yaitu Income atau Expense.

## 6. Pengujian Transactions

Pengujian pada halaman Transactions mencakup penambahan,
perubahan, penghapusan, serta validasi input transaksi.

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| T-01 | Menambahkan Income | Klik Add Transaction, pilih Income, wallet OVO, kategori Income, isi Rp100.000, lalu simpan | Transaksi Income muncul pada riwayat | Transaksi +Rp100.000 berhasil ditambahkan | PASS |
| T-02 | Menambahkan Expense | Klik Add Transaction, pilih Expense, wallet OVO, kategori Food, isi Rp25.000, lalu simpan | Transaksi Expense muncul pada riwayat | Transaksi Food sebesar -Rp25.000 berhasil ditambahkan | PASS |
| T-03 | Mengubah transaksi | Klik Edit pada transaksi Food, ubah nominal menjadi Rp30.000, lalu simpan | Nominal transaksi berubah menjadi Rp30.000 | Transaksi Food menampilkan -Rp30.000 | PASS |
| T-04 | Validasi nominal transaksi | Isi Amount (Rp) dengan nilai 0, lalu klik Save Transaction | Transaksi tidak dapat disimpan | Muncul pesan "Value must be greater than or equal to 1." | PASS |
| T-05 | Menghapus transaksi | Klik Delete pada transaksi Income Rp100.000, lalu konfirmasi | Transaksi terhapus dan saldo berubah | Transaksi berhasil dihapus dan saldo OVO menjadi -Rp29.800 | PASS |

### Hasil Pengujian

Fitur Create, Read, Update, dan Delete (CRUD) pada transaksi berhasil berjalan.

Aplikasi juga berhasil menolak transaksi dengan nominal Rp0. Setiap perubahan transaksi langsung memengaruhi saldo wallet.

## 7. Pengujian Perhitungan Saldo

Pengujian ini dilakukan untuk memastikan saldo yang ditampilkan aplikasi sesuai dengan hasil perhitungan manual.

### 7.1 Perhitungan Saldo Wallet

Saldo wallet dihitung menggunakan rumus:

`Saldo Wallet = Saldo Awal + Total Income - Total Expense`

Berikut perhitungan saldo OVO berdasarkan transaksi yang diuji.

| Tahap | Aktivitas | Perubahan Saldo | Saldo yang Diharapkan |
|---|---|---:|---:|
| 1 | Menambahkan wallet OVO | Rp0 | Rp0 |
| 2 | Mengubah saldo awal OVO | +Rp200 | Rp200 |
| 3 | Menambahkan Income | +Rp100.000 | Rp100.200 |
| 4 | Menambahkan Expense | -Rp25.000 | Rp75.200 |
| 5 | Mengubah Expense menjadi Rp30.000 | -Rp5.000 | Rp70.200 |
| 6 | Menghapus Income Rp100.000 | -Rp100.000 | -Rp29.800 |

Saldo akhir OVO yang muncul pada aplikasi adalah -Rp29.800. Hasil tersebut sesuai dengan perhitungan manual.

Saldo menjadi negatif karena transaksi Income sebesar Rp100.000 dihapus, sementara transaksi Expense sebesar Rp30.000 masih tersimpan.

Pada aplikasi saat ini, saldo wallet dapat bernilai negatif.

### 7.2 Perhitungan Total Balance

Total Balance dihitung dari jumlah saldo seluruh wallet.

| Wallet | Saldo |
|---|---:|
| Cash | Rp636.000 |
| OVO | -Rp29.800 |
| Total Balance | Rp606.200 |

Perhitungan manual:

`Rp636.000 + (-Rp29.800) = Rp606.200`

| Keterangan | Hasil |
|---|---:|
| Total Balance yang diharapkan | Rp606.200 |
| Total Balance pada aplikasi | Rp606.200 |
| Selisih | Rp0 |
| Status | PASS |

### Hasil Pengujian

Perhitungan saldo OVO dan Total Balance sudah benar. Tidak terdapat selisih antara hasil perhitungan manual dan saldo yang ditampilkan aplikasi.

## 8. Pengujian Receipt

Fitur Receipt digunakan untuk menyimpan gambar bukti transaksi. Format gambar yang didukung adalah JPG dan PNG dengan ukuran maksimum 2 MB.

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| R-01 | Mengunggah receipt | Buka form transaksi, klik Upload receipt, lalu pilih gambar | Preview gambar muncul pada form | Preview gambar berhasil ditampilkan | PASS |
| R-02 | Menyimpan receipt | Unggah gambar, klik Save Transaction, refresh halaman, lalu buka kembali transaksi | Receipt tetap tersimpan setelah refresh | Receipt masih dapat ditampilkan | PASS |
| R-03 | Mengganti receipt | Buka transaksi, klik Change, pilih gambar baru, lalu klik Save Transaction | Gambar lama digantikan dengan gambar baru | Receipt berhasil diganti | PASS |
| R-04 | Menghapus receipt | Buka transaksi, klik Remove, lalu klik Save Transaction tanpa mengubah nominal | Receipt terhapus dan nominal transaksi tetap sama | Receipt berhasil dihapus tanpa mengubah nominal | PASS |

### Hasil Pengujian

Receipt berhasil diunggah, disimpan, diganti, dan dihapus. Gambar juga tetap tersedia setelah halaman di-refresh.

Mengubah atau menghapus receipt tidak memengaruhi nominal transaksi selama Amount (Rp) tidak diubah.

## 9. Pengujian Filters

Pengujian Filters dilakukan untuk memastikan pengguna dapat mencari transaksi berdasarkan jenis transaksi, wallet, dan rentang tanggal.

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| F-01 | Filter Income | Klik Filters, lalu pilih Income pada Transaction Type | Hanya transaksi Income yang muncul | Transaksi Gaji sebesar Rp500.000 ditampilkan | PASS |
| F-02 | Filter Expense | Klik Filters, lalu pilih Expense pada Transaction Type | Hanya transaksi Expense yang muncul | Transaksi Food dan Belanja ditampilkan | PASS |
| F-03 | Filter Wallet | Pilih All pada Transaction Type dan OVO pada Wallet | Hanya transaksi OVO yang muncul | Transaksi Food pada OVO ditampilkan | PASS |
| F-04 | Filter rentang tanggal | Isi Start Date 01/12/2026 dan End Date 21/12/2026 | Transaksi dalam rentang tanggal ditampilkan | Transaksi tanggal 15, 16, dan 21 Desember 2026 ditampilkan | PASS |
| F-05 | Filter tanggal tertentu | Pilih rentang tanggal yang hanya mencakup sebagian transaksi | Transaksi di luar rentang tidak ditampilkan | Hanya transaksi yang sesuai dengan tanggal yang dipilih yang muncul | PASS |
| F-06 | Reset Filters | Klik Reset Filters setelah menggunakan filter | Semua filter kembali ke kondisi awal | Transaction Type kembali ke All, Wallet kembali ke All Wallets, dan tanggal dikosongkan | PASS |

### Hasil Pengujian

Semua pilihan Filters berhasil digunakan sesuai fungsinya. Transaksi yang muncul sudah sesuai dengan filter yang dipilih.

Tombol Reset Filters juga berhasil menampilkan kembali seluruh transaksi.

## 10. Pengujian Overview dan Summary

Pengujian halaman Overview dilakukan untuk melihat apakah ringkasan keuangan dan grafik sudah sesuai dengan data transaksi yang tersimpan.

| ID | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| S-01 | Total Balance | Buka Overview setelah melakukan perubahan transaksi | Total Balance sebesar Rp606.200 | Total Balance menampilkan Rp606.200 | PASS |
| S-02 | Income | Buka Overview setelah menghapus Income Rp100.000 | Income sebesar Rp500.000 | Income menampilkan Rp500.000 | PASS |
| S-03 | Expenses | Buka Overview setelah mengubah Food menjadi Rp30.000 | Expenses sebesar Rp394.000 | Expenses menampilkan Rp394.000 | PASS |
| S-04 | Expenses by Category | Periksa grafik pengeluaran pada Overview | Belanja Rp364.000 dan Food Rp30.000 ditampilkan | Grafik menampilkan kategori dan nominal yang sesuai | PASS |
| S-05 | Sinkronisasi wallet | Buka Overview setelah mengubah wallet dan transaksi | Saldo My Wallets sesuai dengan saldo pada Wallets | Cash menampilkan Rp636.000 dan OVO menampilkan -Rp29.800 | PASS |

### 10.1 Verifikasi Income

| Kategori | Nominal |
|---|---:|
| Gaji | Rp500.000 |
| Total | Rp500.000 |

### 10.2 Verifikasi Expenses

| Kategori | Nominal |
|---|---:|
| Belanja | Rp364.000 |
| Food | Rp30.000 |
| Total | Rp394.000 |

### 10.3 Verifikasi Total Balance

Total saldo awal seluruh wallet adalah Rp500.200.

Perhitungan manual:

`Rp500.200 + Rp500.000 - Rp394.000 = Rp606.200`

Nilai tersebut sesuai dengan Total Balance pada halaman Overview.

### Hasil Pengujian

Data Total Balance, Income, Expenses, dan Expenses by Category sudah sesuai dengan hasil perhitungan manual.

Perubahan transaksi dan wallet juga berhasil ditampilkan pada Overview tanpa harus mengubah data secara manual.

## 11. Rekapitulasi Hasil Pengujian

| No. | Fitur | Jumlah Pengujian | PASS | FAIL |
|---|---|---:|---:|---:|
| 1 | Wallets | 4 | 4 | 0 |
| 2 | Categories | 5 | 5 | 0 |
| 3 | Transactions | 5 | 5 | 0 |
| 4 | Receipt | 4 | 4 | 0 |
| 5 | Filters | 6 | 6 | 0 |
| 6 | Overview dan Summary | 5 | 5 | 0 |
| | Total | 29 | 29 | 0 |

Persentase keberhasilan pengujian:

`(29 / 29) x 100% = 100%`

Selain 29 skenario pengujian di atas, perhitungan saldo juga sudah diperiksa secara manual pada bagian 7.

## 12. Pengujian Ulang

Dari 29 skenario yang diuji, semuanya mendapatkan status PASS. Tidak ditemukan kegagalan selama pengujian fitur tersebut, sehingga belum diperlukan pengujian ulang untuk perbaikan bug.

| Keterangan | Hasil |
|---|---|
| Jumlah skenario pengujian | 29 |
| Jumlah skenario PASS | 29 |
| Jumlah skenario FAIL | 0 |
| Pengujian ulang untuk perbaikan bug | Tidak diperlukan |

Hasil ini berlaku untuk pengujian pada lingkungan Local Development. Pengujian perlu dilakukan kembali setelah aplikasi dipublikasikan atau jika terdapat perubahan kode.

## 13. Kesimpulan

Berdasarkan 29 skenario pengujian menggunakan metode Manual Black Box Testing, seluruh skenario mendapatkan status  PASS.

Fitur Wallets, Categories, Transactions, Receipt, dan Filters berhasil berjalan sesuai dengan fungsi yang direncanakan. Perhitungan saldo, ringkasan keuangan, dan grafik pengeluaran juga sudah sesuai dengan data transaksi.

Dengan hasil tersebut, fitur utama Wallet Buddy telah lolos pengujian fungsional pada lingkungan Local Development dan siap dilanjutkan ke tahap pengujian produksi.