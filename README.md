# Bel Sekolah

Aplikasi bel sekolah terjadwal yang berjalan offline di browser (Chrome atau Edge), tanpa server dan tanpa internet.

## Cara pakai
1. Buka `index.html` dengan klik dua kali (Chrome atau Edge).
2. Klik sekali di halaman untuk mengaktifkan suara, lalu biarkan tab tetap terbuka.
3. Atur jadwal di profil (Hari Biasa, Hari Ulangan, atau profil baru), lalu klik **Simpan**.
4. Pilih profil yang berbunyi dengan tombol **Jadikan profil aktif**.

Komputer tidak boleh sleep agar bel berbunyi tepat waktu. Jam mengikuti jam sistem komputer.

## Struktur project
```
index.html        kerangka halaman (hanya markup)
css/style.css     semua tampilan dan tema terang/gelap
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
- Data tersimpan di browser komputer tersebut
