/* util.js: konstanta dan fungsi kecil yang dipakai semua file lain. */
window.Bel = window.Bel || {};

Bel.util = {
  // Urutan tampilan Senin..Minggu. d = nomor hari JavaScript (0 = Minggu).
  DAYS: [
    { n: "Sen", d: 1 }, { n: "Sel", d: 2 }, { n: "Rab", d: 3 }, { n: "Kam", d: 4 },
    { n: "Jum", d: 5 }, { n: "Sab", d: 6 }, { n: "Min", d: 0 }
  ],
  DAYNAMES: ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"],

  // Suara bawaan. Bunyinya dibuat di audio.js (SYNTH), id harus sama.
  BUILTIN: [
    { id: "b:klasik", name: "Bel klasik" },
    { id: "b:dingdong", name: "Ding dong" },
    { id: "b:chime", name: "Chime tiga nada" },
    { id: "b:elektrik", name: "Bel elektrik" },
    { id: "b:gong", name: "Gong" },
    { id: "b:sirene", name: "Sirene" }
  ],

  $: function (sel) { return document.querySelector(sel); },
  uid: function () { return Math.random().toString(36).slice(2, 9); },
  pad: function (n) { return (n < 10 ? "0" : "") + n; },
  clone: function (o) { return JSON.parse(JSON.stringify(o)); },
  sleep: function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); },
  esc: function (s) {
    var map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(s).replace(/[&<>"']/g, function (c) { return map[c]; });
  }
};
