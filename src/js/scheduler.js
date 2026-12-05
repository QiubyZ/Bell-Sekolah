/* scheduler.js: penjadwal. Membaca jam komputer, membunyikan bel yang jamnya cocok.
 * Hanya memakai data yang sudah DISIMPAN (store.saved) dari profil yang AKTIF.
 *
 *  Bel.scheduler.start()         mulai berjalan (cek tiap 0,5 detik)
 *  Bel.scheduler.nextBell(now)   bel berikutnya {it, dt, off} atau null
 *  Bel.scheduler.todayItems(now) bel aktif untuk hari ini
 *  Bel.scheduler.itemsOn(date)   bel aktif untuk hari pada tanggal itu (hari ini atau hari berikutnya)
 *  Bel.scheduler.hooks.tick(now) dipanggil tiap tick, untuk memperbarui layar
 *  Bel.scheduler.hooks.minute()  dipanggil tiap pergantian menit
 *  Bel.scheduler.hooks.fired(hm, item) dipanggil saat bel berbunyi
 */
(function (B) {
  var u = B.util, st = B.store;
  var lastMin = Math.floor(Date.now() / 60000);

  var sch = B.scheduler = {
    hooks: { tick: function () {}, minute: function () {}, fired: function () {} }
  };

  function activeProfile() { return st.profile(st.saved, st.saved.activeId); }

  function fireMinute(d) {
    var hm = u.pad(d.getHours()) + ":" + u.pad(d.getMinutes());
    var p = activeProfile();
    if (!p) return;
    var hits = p.items.filter(function (i) { return i.on && i.time === hm && i.days.indexOf(d.getDay()) >= 0; });
    if (!hits.length) return;
    var it = hits[0];
    B.audio.ring(it.sound, it.repeat, (it.label || "Bel") + " (" + hm + ")");
    sch.hooks.fired(hm, it);
  }

  // Bel aktif pada hari dari tanggal d (profil aktif), urut jam.
  sch.itemsOn = function (d) {
    var p = activeProfile();
    if (!p) return [];
    return p.items.filter(function (i) { return i.on && i.days.indexOf(d.getDay()) >= 0; })
      .sort(function (a, b) { return a.time < b.time ? -1 : a.time > b.time ? 1 : 0; });
  };
  sch.todayItems = function (now) { return sch.itemsOn(now); };

  sch.nextBell = function (now) {
    var p = activeProfile();
    if (!p) return null;
    for (var off = 0; off < 8; off++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
      var list = p.items.filter(function (i) { return i.on && i.days.indexOf(d.getDay()) >= 0; });
      for (var k = 0; k < list.length; k++) {
        var hh = list[k].time.split(":");
        var dt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +hh[0], +hh[1], 0);
        if (dt > now) return { it: list[k], dt: dt, off: off };
      }
    }
    return null;
  };

  function tick() {
    var now = new Date(), cur = Math.floor(now.getTime() / 60000);
    if (cur > lastMin) {
      // Kalau browser sempat menunda timer (tab di latar belakang), menit yang terlewat
      // sampai 3 menit terakhir tetap diperiksa agar bel tidak terlewat.
      var start = cur - lastMin <= 3 ? lastMin + 1 : cur;
      for (var m = start; m <= cur; m++) fireMinute(new Date(m * 60000));
      lastMin = cur;
      sch.hooks.minute();
    }
    sch.hooks.tick(now);
  }

  sch.start = function () { tick(); setInterval(tick, 500); };
})(window.Bel);
