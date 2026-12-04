/* app.js: titik awal. Menyalakan tampilan, lalu penjadwal. */
(function (B) {
  B.ui.init();
  B.lockui.init();
  // Di aplikasi Windows suara boleh langsung aktif. Di browser ini tetap menunggu klik pertama.
  try { B.audio.ensure(); } catch (e) {}
  B.scheduler.start();
})(window.Bel);
