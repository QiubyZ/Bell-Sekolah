# Bel Sekolah

Aplikasi bel sekolah terjadwal yang berjalan offline di Windows. Tanpa server, tanpa internet, mengikuti jam sistem komputer.

## Unduh
Ambil versi terbaru di halaman [Releases](https://github.com/QiubyZ/Bell-Sekolah/releases):
- **Setup**: dipasang seperti aplikasi biasa
- **Portable**: langsung dijalankan tanpa pasang

Windows mungkin menampilkan peringatan SmartScreen karena aplikasi belum ditandatangani. Pilih **More info**, lalu **Run anyway**.

## Tampilan
Beranda: jam, hitung mundur ke bel berikutnya, dan jadwal hari ini.

![Beranda](docs/screenshots/beranda.png)

Profil jadwal (Hari Biasa, Hari Ulangan) dan pengaturan hari untuk semua bel.

![Profil jadwal](docs/screenshots/profil.png)

Daftar bel: jam, nama, hari, jenis suara, dan jumlah bunyi.

![Daftar bel](docs/screenshots/jadwal.png)

<p>
  <img src="docs/screenshots/suara.png" alt="Jenis suara" height="420">
  &nbsp;
  <img src="docs/screenshots/cadangan.png" alt="Cadangan jadwal" height="420">
</p>

Kiri: jenis suara bawaan dan suara unggahan sendiri. Kanan: cadangan jadwal.

## Fungsi
- **Jadwal bel**: tiap bel punya jam, nama, hari (Senin sampai Minggu), jenis suara, dan jumlah bunyi (1, 2, 3, atau 5 kali)
- **Profil jadwal**: buat beberapa profil, misalnya Hari Biasa dan Hari Ulangan. Hanya profil yang aktif yang berbunyi. Bisa ditambah, diduplikat, diganti nama, dan dihapus
- **Jenis suara**: 6 suara bawaan (bel klasik, ding dong, chime, bel elektrik, gong, sirene) dan unggah suara sendiri (mp3, wav, ogg, maksimal 8 MB)
- **Simpan**: perubahan baru berlaku setelah klik Simpan, dan bisa dibatalkan sebelum itu
- **Bel berikutnya**: jam berjalan, hitung mundur, dan daftar bel hari ini
- **Pratinjau hari berikutnya**: di samping judul "Jadwal hari ini" ada tombol Besok dan nama 5 hari berikutnya untuk melihat jadwal hari itu (profil aktif)
- **Urutkan daftar bel**: berdasarkan Waktu, atau Hari lalu waktu (dikelompokkan, mis. "Senin sampai Kamis" dan "Jumat"). Pilihan diingat
- **Tambah bel dengan konfirmasi**: tombol Tambah bel membuka form terpisah; bel baru masuk ke daftar hanya setelah klik **Tambahkan ke jadwal**, lalu barisnya disorot agar mudah ditemukan
- **Kolom jam ala Windows**: klik muncul daftar jam (tiap 5 menit), atau ketik langsung (7, 730, 0730, 7:30, 7.30, menit bebas seperti 09:37). Daftar otomatis loncat ke jam yang cocok, panah atas/bawah dan Enter untuk memilih
- **Atur hari massal**: terapkan satu set hari ke semua bel dalam profil
- **Tes bel dan volume**: tombol Coba di tiap bel, tombol Hentikan, dan pengatur volume
- **Kunci jadwal (password)**: jadwal bisa dikunci supaya tidak terubah sembarangan. Klik **Atur kunci jadwal** untuk membuat password, edit jadwal seperti biasa, lalu klik **Kunci sekarang** setelah selesai. Saat terkunci semua tombol edit mati, tetapi bel tetap berbunyi, tombol Coba dan volume tetap bisa dipakai, dan ganti profil aktif boleh (bisa dimatikan di **Pengaturan kunci**). Untuk mengedit lagi klik **Terkunci. Buka kunci** dan masukkan password
- **Kode pemulihan**: saat membuat password muncul kode 12 karakter (sekali saja). Kalau lupa password, klik **Lupa password?** dan masukkan kode itu; password lama dihapus dan jadwal tidak hilang
- **Pengaman tambahan**: kunci otomatis setelah 10 menit tanpa aktivitas (bila tidak ada perubahan yang belum disimpan), dan 5 kali salah password berarti harus menunggu 30 detik
- **Cadangan jadwal**: salin jadwal sebagai teks dan pulihkan di komputer lain (file suara unggahan tidak ikut)

## Berjalan di latar belakang
- Tidak melambat saat jendela di-minimize
- Komputer tidak masuk mode sleep selama aplikasi jalan (layar tetap boleh mati)
- Tombol close menyembunyikan aplikasi ke ikon tray dan bel tetap berbunyi. Untuk menutup total, klik kanan ikon tray lalu pilih **Keluar**
- Menu tray **Jalankan saat Windows menyala** membuat aplikasi hidup otomatis
- Suara langsung aktif tanpa perlu klik

## Tentang kunci
Password disimpan sebagai hash (PBKDF2), bukan teks asli, dan status terkunci tetap berlaku setelah aplikasi dibuka ulang.
Kunci ini mencegah jadwal terubah oleh orang lain yang memakai aplikasi, bukan enkripsi. Orang yang bisa membuka folder data komputer ini masih bisa menghapus datanya. Di aplikasi Windows yang terpasang, F12 dan menu pengembang dimatikan agar kunci tidak mudah dilewati.

## Lokasi data
Jadwal dan suara unggahan tersimpan di `%APPDATA%\Bel Sekolah\` (`Local Storage` untuk jadwal, `IndexedDB` untuk suara). Versi Setup dan Portable memakai data yang sama di komputer yang sama.

## Untuk pengembang
```
electron/main.js   pembungkus Electron (tray, anti-sleep, tanpa throttle)
build/icon.png     ikon aplikasi
package.json       pengaturan Electron dan pembuat .exe
.github/workflows/build-windows.yml   build .exe di GitHub Actions
src/               aplikasi web
  index.html       kerangka halaman
  css/style.css    tampilan dan tema terang/gelap
  js/
    util.js        konstanta dan fungsi kecil
    storage.js     data jadwal, simpan/muat, file suara
    timefield.js   kolom jam dengan daftar dan ketik manual
    lock.js        logika kunci: hash password, kode pemulihan, batas percobaan
    audio.js       mesin suara
    scheduler.js   penjadwal: baca jam komputer, bunyikan bel
    ui.js          layar dan tombol
    lockui.js      tombol Kunci, dialog password, mematikan tombol edit saat terkunci
    app.js         titik awal
```
- Jalankan: `npm install`, lalu `npm start`
- Bangun .exe: `npm run dist` (hasil di `dist/`)
- Rilis otomatis: setiap push ke `main` yang mengubah `src/`, `electron/`, `build/`, atau `package.json` membangun .exe dan membuat Release baru (versi = major.minor di `package.json` + nomor build, mis. `v1.1.7`). Perubahan README atau gambar tidak memicu build. Naikkan major atau minor di `package.json` untuk rilis besar
- Urutan `<script>` di `src/index.html` penting karena tiap file memakai file di atasnya. Semua berbagi satu objek global `Bel` (bukan ES module)
- Alur data: `ui.js` mengubah `Bel.store.state` (draft), Simpan menyalinnya ke `Bel.store.saved`, dan `scheduler.js` hanya membaca `saved` dari profil aktif
