# Bel Sekolah

Aplikasi bel sekolah terjadwal yang berjalan offline, tanpa server dan tanpa internet.
Tersedia sebagai aplikasi Windows (standalone) dan sebagai halaman web biasa.

## Aplikasi Windows (disarankan)
Berjalan di latar belakang walaupun jendela di-minimize atau di-close:
- tidak melambat saat di-minimize
- komputer tidak masuk mode sleep selama aplikasi jalan (layar tetap boleh mati)
- tombol close menyembunyikan ke ikon tray, bel tetap jalan. Untuk menutup total: klik kanan ikon tray, pilih **Keluar**
- klik kanan ikon tray, centang **Jalankan saat Windows menyala** agar bel hidup otomatis tiap hari
- suara langsung aktif tanpa perlu klik

### Cara mendapatkan file .exe
File .exe dibuat otomatis oleh GitHub Actions:
1. Buka tab **Actions** di repo ini, pilih **Build Windows**, klik **Run workflow**.
2. Tunggu sekitar 3 sampai 5 menit sampai selesai.
3. Buka hasil run itu, bagian **Artifacts**, unduh `Bel-Sekolah-Windows`.
4. Di dalamnya ada dua file: `Bel-Sekolah-Setup-*.exe` (pasang di Windows) dan `Bel-Sekolah-Portable-*.exe` (langsung jalan tanpa pasang).

Untuk membuat Release dengan file .exe terlampir, buat tag, misalnya `git tag v1.0.0 && git push origin v1.0.0`.

Kalau ingin membangun sendiri di Windows: pasang Node.js, lalu `npm install` dan `npm run dist`. Hasilnya di folder `dist/`. Untuk mencoba tanpa membangun: `npm start`.

Windows mungkin menampilkan peringatan SmartScreen karena aplikasi tidak ditandatangani. Klik **More info**, lalu **Run anyway**.

## Versi web (tanpa pasang)
Buka `src/index.html` di Chrome atau Edge, klik sekali di halaman untuk mengaktifkan suara, dan biarkan tab terbuka.
Browser bisa menunda tab yang di-minimize, jadi untuk pemakaian harian pakai aplikasi Windows.

## Cara pakai
1. Atur jadwal di profil (Hari Biasa, Hari Ulangan, atau profil baru), lalu klik **Simpan**.
2. Pilih profil yang berbunyi dengan tombol **Jadikan profil aktif**.
3. Jam mengikuti jam sistem komputer.

## Struktur project
```
electron/main.js   pembungkus aplikasi Windows (tray, anti-sleep, tanpa throttle)
build/icon.png     ikon aplikasi
package.json      pengaturan Electron dan pembuat .exe
.github/workflows/build-windows.yml   pembuat .exe otomatis
src/               aplikasi web itu sendiri
  index.html       kerangka halaman (hanya markup)
  css/style.css    semua tampilan dan tema terang/gelap
  js/
    util.js         konstanta (nama hari, suara bawaan) dan fungsi kecil
    storage.js      data jadwal, simpan/muat (localStorage), file suara (IndexedDB)
    audio.js        mesin suara: membuat suara bawaan dan memutar suara unggahan
    scheduler.js    penjadwal: membaca jam komputer dan membunyikan bel
    ui.js           menggambar layar dan menangani klik
    app.js          titik awal, menyalakan ui lalu penjadwal
```

Urutan `<script>` di `index.html` penting karena tiap file memakai file di atasnya.
Semua file berbagi satu objek global `Bel` (bukan ES module, supaya tetap bisa dibuka dari `file://`).

Alur data: `ui.js` mengubah `Bel.store.state` (draft). Tombol Simpan menyalinnya ke `Bel.store.saved`.
`scheduler.js` hanya membaca `saved` dari profil yang aktif.

## Fitur
- Jadwal per bel: jam, nama, hari, jenis suara, jumlah bunyi
- 6 suara bawaan dan unggah suara sendiri (mp3, wav, ogg, maksimal 8 MB)
- Beberapa profil jadwal dan cadangan jadwal dalam bentuk teks
- Data tersimpan di komputer tersebut (penyimpanan browser/aplikasi)
