/* lock.js: logika kunci jadwal (password). Tanpa tampilan; tampilannya ada di lockui.js.
 *
 *  Password tidak pernah disimpan polos. Yang disimpan hanya hasil hash (PBKDF2) beserta garamnya.
 *  Status kunci (terkunci/terbuka) ikut tersimpan, jadi setelah aplikasi dibuka ulang tetap terkunci.
 *
 *  Catatan jujur: ini pengaman agar jadwal tidak terubah sembarangan oleh orang lain yang memakai
 *  komputer yang sama. Ini bukan enkripsi: orang yang menguasai file komputer ini bisa menghapus data aplikasi.
 */
(function (B) {
  var KEY = "belsekolah.lock.v1";
  var ITER = 150000;
  var MAX_FAIL = 5, WAIT_SEC = 30;
  var ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa I, O, 0, 1 agar tidak membingungkan

  var rec = load(); // {salt, hash, rsalt, rhash, locked, allowSwitch, autoLock, fail, until} atau null

  function load() {
    try { var r = JSON.parse(localStorage.getItem(KEY)); return r && r.hash ? r : null; } catch (e) { return null; }
  }
  function persist() {
    try { if (rec) localStorage.setItem(KEY, JSON.stringify(rec)); else localStorage.removeItem(KEY); return true; } catch (e) { return false; }
  }

  /* ---------- hash ---------- */
  function toB64(bytes) { var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s); }
  function fromB64(b) { var s = atob(b), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function rand(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }

  // Hash cadangan bila crypto.subtle tidak tersedia (lebih lemah, tapi tetap bukan teks polos).
  function weakHash(text, salt) {
    var h1 = 0x811c9dc5, h2 = 0x1b873593, s = salt + "|" + text;
    for (var r = 0; r < 20000; r++) {
      for (var i = 0; i < s.length; i++) {
        h1 = Math.imul(h1 ^ s.charCodeAt(i), 16777619) >>> 0;
        h2 = Math.imul(h2 + h1 + i, 2246822519) >>> 0;
      }
    }
    return "w" + h1.toString(16) + h2.toString(16);
  }
  function derive(secret, saltB64) {
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      var enc = new TextEncoder();
      return crypto.subtle.importKey("raw", enc.encode(secret), "PBKDF2", false, ["deriveBits"]).then(function (k) {
        return crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromB64(saltB64), iterations: ITER, hash: "SHA-256" }, k, 256);
      }).then(function (bits) { return toB64(new Uint8Array(bits)); });
    }
    return Promise.resolve(weakHash(secret, saltB64));
  }
  function same(a, b) {
    if (a.length !== b.length) return false;
    var d = 0; for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return d === 0;
  }
  function newSalt() { return window.crypto && crypto.getRandomValues ? toB64(rand(16)) : String(Math.random()).slice(2); }
  function makeCode() {
    var bytes = window.crypto && crypto.getRandomValues ? rand(12) : Array.from({ length: 12 }, function () { return Math.floor(Math.random() * 256); });
    var s = ""; for (var i = 0; i < 12; i++) s += ALPHABET[bytes[i] % ALPHABET.length];
    return s;
  }
  function normCode(c) { return String(c).toUpperCase().replace(/[^A-Z0-9]/g, ""); }
  function fmtCode(c) { return c.slice(0, 4) + "-" + c.slice(4, 8) + "-" + c.slice(8, 12); }

  /* ---------- pembatasan percobaan ---------- */
  function waitLeft() { return rec && rec.until > Date.now() ? Math.ceil((rec.until - Date.now()) / 1000) : 0; }
  function failed() {
    rec.fail = (rec.fail || 0) + 1;
    if (rec.fail >= MAX_FAIL) { rec.until = Date.now() + WAIT_SEC * 1000; rec.fail = 0; }
    persist();
    return { ok: false, wait: waitLeft(), left: MAX_FAIL - (rec.fail || 0) };
  }
  function passed() { rec.fail = 0; rec.until = 0; persist(); }
  function check(secret, hashKey, saltKey, normalize) {
    if (!rec) return Promise.resolve({ ok: false, wait: 0 });
    var w = waitLeft();
    if (w) return Promise.resolve({ ok: false, wait: w });
    var s = normalize ? normCode(secret) : secret;
    return derive(s, rec[saltKey]).then(function (h) {
      if (same(h, rec[hashKey])) { passed(); return { ok: true }; }
      return failed();
    });
  }

  /* ---------- API ---------- */
  var lock = B.lock = {
    hasPassword: function () { return !!rec; },
    isLocked: function () { return !!(rec && rec.locked); },
    allowSwitch: function () { return !rec || rec.allowSwitch !== false; },
    autoLock: function () { return !!rec && rec.autoLock !== false; },
    waitLeft: waitLeft,

    // Buat password pertama kali. Mengembalikan kode pemulihan (teks siap tampil). Status tetap terbuka.
    create: function (pw) {
      var salt = newSalt(), rsalt = newSalt(), code = makeCode();
      return Promise.all([derive(pw, salt), derive(code, rsalt)]).then(function (h) {
        rec = { salt: salt, hash: h[0], rsalt: rsalt, rhash: h[1], locked: false, allowSwitch: true, autoLock: true, fail: 0, until: 0 };
        persist();
        return fmtCode(code);
      });
    },
    // Ganti password. Wajib menyertakan password lama.
    change: function (oldPw, newPw) {
      return check(oldPw, "hash", "salt").then(function (r) {
        if (!r.ok) return r;
        var salt = newSalt();
        return derive(newPw, salt).then(function (h) { rec.salt = salt; rec.hash = h; persist(); return { ok: true }; });
      });
    },
    // Hapus password (butuh password saat ini). Jadwal menjadi bebas diedit lagi.
    remove: function (pw) {
      return check(pw, "hash", "salt").then(function (r) { if (r.ok) { rec = null; persist(); } return r; });
    },
    verify: function (pw) { return check(pw, "hash", "salt"); },
    // Lupa password: kode pemulihan membuka kunci dan menghapus password lama.
    recover: function (code) {
      return check(code, "rhash", "rsalt", true).then(function (r) { if (r.ok) { rec = null; persist(); } return r; });
    },
    lock: function () { if (rec) { rec.locked = true; persist(); } },
    unlock: function () { if (rec) { rec.locked = false; persist(); } },
    setOptions: function (o) {
      if (!rec) return;
      if (typeof o.allowSwitch === "boolean") rec.allowSwitch = o.allowSwitch;
      if (typeof o.autoLock === "boolean") rec.autoLock = o.autoLock;
      persist();
    }
  };
})(window.Bel);
