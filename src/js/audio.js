/* audio.js: mesin suara.
 * Suara bawaan dibuat langsung oleh browser (Web Audio), suara unggahan diputar dari file.
 *
 *  Bel.audio.ring(soundId, repeat, label)  bunyikan bel
 *  Bel.audio.stopAll()                     hentikan
 *  Bel.audio.activate()                    wajib dipanggil dari klik pengguna
 *  Bel.audio.hooks.ringing(label|null)     dipanggil saat mulai/selesai berbunyi
 *  Bel.audio.hooks.status()                dipanggil saat status aktif berubah
 */
(function (B) {
  var u = B.util, st = B.store;
  var ctx = null, master = null, active = null, session = 0;

  var audio = B.audio = {
    hooks: { ringing: function () {}, status: function () {} }
  };

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
      ctx.onstatechange = function () { audio.hooks.status(); };
    }
    if (ctx.state === "suspended") ctx.resume().then(function () { audio.hooks.status(); }, function () {});
    master.gain.value = st.state.volume;
    return ctx;
  }

  /* ---------- Pembuat suara ---------- */
  // Satu pukulan lonceng: beberapa nada yang meredam dengan kecepatan berbeda.
  function strike(bus, t, f, dur, vol) {
    [[1, 1], [2.76, 0.5], [5.4, 0.25], [8.93, 0.12]].forEach(function (p) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f * p[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * p[1], t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (p[0] > 3 ? 2 : 1));
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
    });
  }
  // Satu nada datar atau menyapu (untuk bel elektrik dan sirene).
  function tone(bus, t, type, f0, f1, dur, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.linearRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02);
    g.gain.setValueAtTime(vol, t + dur - 0.04); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  // Setiap fungsi mengembalikan lama suara dalam detik.
  var SYNTH = {
    klasik: function (b, t) { for (var i = 0; i < 20; i++) strike(b, t + i * 0.12, 700, 0.45, 0.45); return 2.7; },
    dingdong: function (b, t) { strike(b, t, 784, 1.6, 0.6); strike(b, t + 0.85, 659, 2.2, 0.6); return 3.1; },
    chime: function (b, t) { [523, 659, 784].forEach(function (f, i) { strike(b, t + i * 0.45, f, 1.8, 0.5); }); return 3.0; },
    elektrik: function (b, t) { for (var i = 0; i < 6; i++) tone(b, t + i * 0.3, "square", 1800, 0, 0.16, 0.16); return 1.9; },
    gong: function (b, t) { strike(b, t, 110, 4.5, 0.8); strike(b, t, 165, 3.5, 0.4); return 4.6; },
    sirene: function (b, t) { for (var i = 0; i < 2; i++) tone(b, t + i * 1.5, "triangle", 600, 1100, 1.5, 0.35); return 3.1; }
  };

  /* ---------- Pemutaran ---------- */
  // Putar satu kali. Selesai (resolve) saat suara habis atau dihentikan.
  function playOnce(id) {
    return new Promise(function (res) {
      if (id.indexOf("b:") === 0) {
        var c = ensureCtx();
        if (!c || !SYNTH[id.slice(2)]) return res();
        var bus = c.createGain(); bus.connect(master);
        var dur = SYNTH[id.slice(2)](bus, c.currentTime + 0.05), timer;
        var done = function () { clearTimeout(timer); try { bus.disconnect(); } catch (e) {} res(); };
        timer = setTimeout(done, (dur + 0.15) * 1000);
        active = { stop: done };
      } else {
        B.files.get(id.slice(2)).then(function (rec) {
          if (!rec) return res();
          var url = URL.createObjectURL(rec.blob), a = new Audio(url);
          a.volume = st.state.volume;
          var end = function () { URL.revokeObjectURL(url); res(); };
          a.onended = end; a.onerror = end;
          active = { stop: function () { a.pause(); end(); } };
          a.play().catch(end);
        });
      }
    });
  }

  audio.stopAll = function () {
    session++;
    if (active) { active.stop(); active = null; }
    audio.hooks.ringing(null);
  };

  audio.ring = async function (id, repeat, label) {
    audio.stopAll();
    var my = session;
    audio.hooks.ringing(label);
    for (var i = 0; i < repeat; i++) {
      if (my !== session) return;
      await playOnce(id);
      if (my !== session) return;
      if (i < repeat - 1) await u.sleep(500);
    }
    if (my === session) audio.hooks.ringing(null);
  };

  audio.ensure = ensureCtx;
  audio.isRunning = function () { return !!(ctx && ctx.state === "running"); };
  audio.hasContext = function () { return !!ctx; };
  audio.setVolume = function (v) { if (master) master.gain.value = v; };

  // Browser hanya mengizinkan suara setelah ada klik. Layar juga dijaga agar tidak mati.
  audio.activate = function () {
    ensureCtx();
    audio.hooks.status();
    try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function () {}, function () {}); } catch (e) {}
  };
})(window.Bel);
