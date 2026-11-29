/* storage.js: data jadwal dan penyimpanannya.
 *
 *  Bel.store.saved  = data yang sudah disimpan (dipakai penjadwal untuk membunyikan bel)
 *  Bel.store.state  = salinan kerja yang sedang diedit di layar (draft)
 *  Tombol Simpan menyalin state ke saved, lalu menulis ke localStorage.
 *
 *  Bel.files = penyimpanan file suara unggahan (IndexedDB).
 */
(function (B) {
  var u = B.util;
  var KEY = "belsekolah.v1";
  var WD = [1, 2, 3, 4, 5]; // Senin sampai Jumat

  function item(time, label, days, sound, repeat) {
    return { id: u.uid(), time: time, label: label, days: days, sound: sound, repeat: repeat || 1, on: true };
  }

  // Data awal saat aplikasi pertama kali dibuka: dua profil contoh.
  function seed() {
    var a = u.uid(), b = u.uid();
    return {
      activeId: a, volume: 1, sounds: [],
      profiles: [
        { id: a, name: "Hari Biasa", items: [
          item("07:00", "Bel masuk sekolah", WD, "b:klasik", 1),
          item("07:15", "Jam pelajaran 1", WD, "b:dingdong"),
          item("08:45", "Istirahat pertama", WD, "b:chime"),
          item("09:00", "Masuk kembali", WD, "b:dingdong"),
          item("10:30", "Istirahat kedua", WD, "b:chime"),
          item("10:45", "Masuk kembali", WD, "b:dingdong"),
          item("12:15", "Pulang sekolah", WD, "b:klasik", 3)
        ] },
        { id: b, name: "Hari Ulangan", items: [
          item("07:15", "Masuk ruang ulangan", WD, "b:klasik"),
          item("07:30", "Mulai ulangan sesi 1", WD, "b:dingdong"),
          item("08:55", "Lima menit lagi", WD, "b:elektrik"),
          item("09:00", "Selesai sesi 1", WD, "b:gong"),
          item("09:15", "Mulai ulangan sesi 2", WD, "b:dingdong"),
          item("10:40", "Lima menit lagi", WD, "b:elektrik"),
          item("10:45", "Selesai sesi 2", WD, "b:gong"),
          item("11:00", "Pulang sekolah", WD, "b:klasik", 3)
        ] }
      ]
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.profiles && s.profiles.length) { s.sounds = s.sounds || []; s.volume = s.volume || 1; return s; }
      }
    } catch (e) { /* abaikan, pakai data awal */ }
    return seed();
  }

  var store = B.store = { saved: load(), state: null, viewId: null, storageOk: false };
  store.state = u.clone(store.saved);
  store.viewId = store.state.activeId;

  // Tulis data tersimpan ke localStorage. Mengembalikan false kalau diblokir browser.
  store.persist = function () {
    try { localStorage.setItem(KEY, JSON.stringify(store.saved)); return true; } catch (e) { return false; }
  };
  store.storageOk = store.persist();

  store.profile = function (data, id) { return data.profiles.filter(function (p) { return p.id === id; })[0]; };
  store.viewProfile = function () {
    var p = store.profile(store.state, store.viewId);
    if (!p) { p = store.state.profiles[0]; store.viewId = p.id; }
    return p;
  };
  store.sortItems = function (p) { p.items.sort(function (a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : 0; }); };
  store.isDirty = function () { return JSON.stringify(store.state) !== JSON.stringify(store.saved); };
  store.soundName = function (id) {
    var all = u.BUILTIN.concat(store.saved.sounds);
    var f = all.filter(function (s) { return s.id === id; })[0];
    return f ? f.name : "Bel klasik";
  };
  // Tombol Simpan.
  store.save = function () { store.saved = u.clone(store.state); return store.persist(); };

  B.model = { item: item, WD: WD };

  /* ---------- File suara unggahan (IndexedDB, cadangan di memori) ---------- */
  var mem = new Map(), dbp = null;
  function db() {
    if (!dbp) dbp = new Promise(function (ok, no) {
      try {
        var r = indexedDB.open("belsekolah", 1);
        r.onupgradeneeded = function () { r.result.createObjectStore("sounds", { keyPath: "id" }); };
        r.onsuccess = function () { ok(r.result); };
        r.onerror = function () { no(r.error); };
      } catch (e) { no(e); }
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, no) {
        var t = d.transaction("sounds", mode), req = fn(t.objectStore("sounds"));
        t.oncomplete = function () { ok(req && req.result); };
        t.onerror = function () { no(t.error); };
      });
    });
  }
  B.files = {
    // true kalau berhasil disimpan permanen, false kalau hanya di memori.
    put: function (rec) { mem.set(rec.id, rec); return tx("readwrite", function (s) { return s.put(rec); }).then(function () { return true; }, function () { return false; }); },
    get: function (id) { if (mem.has(id)) return Promise.resolve(mem.get(id)); return tx("readonly", function (s) { return s.get(id); }).catch(function () { return null; }); },
    del: function (id) { mem.delete(id); return tx("readwrite", function (s) { return s.delete(id); }).catch(function () {}); }
  };
})(window.Bel);
