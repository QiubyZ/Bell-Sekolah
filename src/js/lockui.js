/* lockui.js: tombol Kunci, kotak dialog password, dan penonaktifan tombol edit saat terkunci.
 *
 *  Bel.lockui.apply()  dipanggil ui.js setelah setiap penggambaran ulang layar
 *  Bel.lockui.guard()  dipanggil ui.js sebelum mengubah data; true berarti diblokir karena terkunci
 *  Bel.lockui.init()   dipanggil sekali oleh app.js
 */
(function (B) {
  var u = B.util, st = B.store, lk = B.lock, $ = u.$, esc = u.esc;
  var ui = B.lockui = {};
  var IDLE_MS = 10 * 60 * 1000;
  var lastAct = Date.now();

  var ICON_CLOSED = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  var ICON_OPEN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-1.5"/></svg>';

  /* ---------- Status kunci di layar ---------- */
  ui.guard = function () {
    if (!lk.isLocked()) return false;
    B.toast("Jadwal terkunci. Klik Buka kunci untuk mengedit.");
    return true;
  };

  // Dipanggil ui.js setelah setiap penggambaran ulang layar.
  ui.apply = function () {
    var locked = lk.isLocked(), has = lk.hasPassword(), btn = $("#lockBtn");
    btn.classList.toggle("locked", locked);
    if (!has) btn.innerHTML = ICON_OPEN + "<span>Atur kunci jadwal</span>";
    else if (locked) btn.innerHTML = ICON_CLOSED + "<span>Terkunci. Buka kunci</span>";
    else btn.innerHTML = ICON_OPEN + "<span>Terbuka. Kunci sekarang</span>";
    $("#lockSet").hidden = !(has && !locked);
    $("#editor").classList.toggle("is-locked", locked);
    if (locked) { $("#addForm").hidden = true; $("#addBell").setAttribute("aria-expanded", "false"); }

    $("#save").hidden = locked;
    $("#revert").hidden = locked || !st.isDirty();

    // Elemen yang tidak ikut digambar ulang: status disabled mengikuti kunci (terkunci = mati, terbuka = hidup).
    ["#pname", "#addProfile", "#dup", "#bulkApply", "#addBell", "#pick", "#file", "#restoreBackup", "#bulkDays .chip"].forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) { el.disabled = locked; });
    });
    if (!locked) return;

    $("#saveTxt").textContent = "Terkunci. Buka kunci untuk mengedit jadwal.";
    $("#savebar").classList.remove("dirty");
    // Digambar ulang tiap render dan hitungan disabled-nya dihitung ui.js, jadi di sini hanya mematikan.
    var off = ["#delProfile", "#rows input", "#rows select", "#rows .chip", "#rows .del", "#sounds .sd"];
    if (!lk.allowSwitch()) off.push("#activate");
    off.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) { el.disabled = true; });
    });
  };

  function lockNow() {
    if (st.isDirty()) { B.toast("Simpan atau batalkan perubahan dulu sebelum mengunci."); return false; }
    lk.lock(); B.ui.render(); B.toast("Jadwal dikunci");
    return true;
  }
  function unlocked() { lk.unlock(); B.ui.render(); B.toast("Kunci dibuka. Jadwal bisa diedit."); }

  /* ---------- Dialog ---------- */
  var dlg, mode, codeShown = "";
  function field(id, label, type, extra) {
    return '<div class="fld"><label for="' + id + '">' + label + '</label><input id="' + id + '" type="' + (type || "password") + '" autocomplete="off"' + (extra || "") + "></div>";
  }
  function setErr(msg) { $("#lockErr").textContent = msg || ""; }
  function waitMsg(r) { return r.wait ? "Terlalu banyak percobaan salah. Coba lagi dalam " + r.wait + " detik." : "Password salah."; }

  function open(m) {
    mode = m; setErr("");
    var title, body, ok, cancel = true;
    if (m === "create") {
      title = "Buat password kunci";
      body = '<p class="help">Password dipakai untuk membuka kunci saat jadwal mau diedit. Minimal 4 karakter.</p>' +
        field("lk-new", "Password baru") + field("lk-new2", "Ulangi password");
      ok = "Buat password";
    } else if (m === "code") {
      title = "Simpan kode pemulihan";
      body = '<p class="help">Kode ini dipakai kalau Anda lupa password. Kode hanya ditampilkan sekali. Catat atau salin sekarang dan simpan di tempat aman.</p>' +
        '<div class="code" id="lk-code">' + esc(codeShown) + '</div>' +
        '<p class="help">Jadwal masih terbuka. Klik <b>Kunci sekarang</b> setelah selesai mengedit.</p>' +
        '<button type="button" class="btn sm" id="lk-copy">Salin kode</button>';
      ok = "Sudah saya simpan"; cancel = false;
    } else if (m === "unlock") {
      title = "Buka kunci jadwal";
      body = field("lk-pw", "Password") + '<p class="help" style="margin:10px 0 0"><button type="button" class="linkbtn" id="lk-forgot">Lupa password?</button></p>';
      ok = "Buka kunci";
    } else if (m === "forgot") {
      title = "Pakai kode pemulihan";
      body = '<p class="help">Masukkan kode pemulihan 12 huruf/angka. Password lama akan dihapus dan Anda bisa membuat yang baru.</p>' +
        field("lk-rec", "Kode pemulihan", "text", ' placeholder="XXXX-XXXX-XXXX" autocapitalize="characters" spellcheck="false"');
      ok = "Pulihkan";
    } else {
      title = "Pengaturan kunci";
      body = '<label class="chk"><input type="checkbox" id="lk-allow"' + (lk.allowSwitch() ? " checked" : "") + '> Boleh ganti profil aktif saat terkunci (mis. Hari Biasa ke Hari Ulangan)</label>' +
        '<label class="chk"><input type="checkbox" id="lk-auto"' + (lk.autoLock() ? " checked" : "") + '> Kunci otomatis setelah 10 menit tanpa aktivitas</label>' +
        '<div class="sub-h">Ubah atau hapus password</div>' +
        field("lk-cur", "Password saat ini") + field("lk-new", "Password baru (kosongkan bila tidak diganti)") + field("lk-new2", "Ulangi password baru") +
        '<button type="button" class="btn sm danger" id="lk-remove" style="margin-top:12px">Hapus password</button>';
      ok = "Simpan pengaturan";
    }
    $("#lockTitle").textContent = title;
    $("#lockBody").innerHTML = body;
    $("#lockOk").textContent = ok;
    $("#lockCancel").hidden = !cancel;
    if (!dlg.open) dlg.showModal();
    var first = dlg.querySelector("input:not([type=checkbox])") || $("#lockOk");
    setTimeout(function () { first.focus(); }, 0);
  }
  function close() { if (dlg.open) dlg.close(); }

  function submit(e) {
    e.preventDefault(); setErr("");
    var v = function (id) { var el = $("#" + id); return el ? el.value : ""; };
    var busy = $("#lockOk"); busy.disabled = true;
    var done = function () { busy.disabled = false; };

    if (mode === "create") {
      var p1 = v("lk-new"), p2 = v("lk-new2");
      if (p1.length < 4) { setErr("Password minimal 4 karakter."); return done(); }
      if (p1 !== p2) { setErr("Kedua password tidak sama."); return done(); }
      lk.create(p1).then(function (code) { codeShown = code; B.ui.render(); open("code"); done(); });
    } else if (mode === "code") {
      codeShown = ""; close(); done(); B.toast("Password dibuat. Klik Kunci sekarang setelah selesai mengedit.");
    } else if (mode === "unlock") {
      lk.verify(v("lk-pw")).then(function (r) {
        if (r.ok) { close(); unlocked(); } else { setErr(waitMsg(r)); $("#lk-pw").select(); }
        done();
      });
    } else if (mode === "forgot") {
      lk.recover(v("lk-rec")).then(function (r) {
        if (r.ok) { close(); B.ui.render(); B.toast("Kunci dibuka dan password dihapus. Buat password baru dari tombol Atur kunci."); }
        else setErr(r.wait ? waitMsg(r) : "Kode pemulihan salah.");
        done();
      });
    } else {
      lk.setOptions({ allowSwitch: $("#lk-allow").checked, autoLock: $("#lk-auto").checked });
      var cur = v("lk-cur"), n1 = v("lk-new"), n2 = v("lk-new2");
      if (!n1 && !n2) { close(); B.ui.render(); B.toast("Pengaturan disimpan"); return done(); }
      if (n1.length < 4) { setErr("Password baru minimal 4 karakter."); return done(); }
      if (n1 !== n2) { setErr("Kedua password baru tidak sama."); return done(); }
      lk.change(cur, n1).then(function (r) {
        if (r.ok) { close(); B.ui.render(); B.toast("Password diganti"); } else setErr(waitMsg(r));
        done();
      });
    }
  }

  /* ---------- Mulai ---------- */
  ui.init = function () {
    dlg = $("#lockDlg");
    $("#lockForm").addEventListener("submit", submit);
    $("#lockCancel").addEventListener("click", close);
    dlg.addEventListener("cancel", function (e) { if (mode === "code") e.preventDefault(); }); // kode wajib dikonfirmasi dulu
    dlg.addEventListener("click", function (e) {
      if (e.target.id === "lk-forgot") open("forgot");
      if (e.target.id === "lk-copy") {
        var t = codeShown;
        try { navigator.clipboard.writeText(t).then(function () { B.toast("Kode disalin"); }, function () { B.toast("Gagal menyalin. Catat kodenya secara manual."); }); }
        catch (err) { B.toast("Gagal menyalin. Catat kodenya secara manual."); }
      }
      if (e.target.id === "lk-remove") {
        var cur = $("#lk-cur").value;
        setErr("");
        lk.remove(cur).then(function (r) {
          if (r.ok) { close(); B.ui.render(); B.toast("Password dihapus. Jadwal bebas diedit."); } else setErr(waitMsg(r));
        });
      }
    });

    $("#lockBtn").addEventListener("click", function () {
      if (!lk.hasPassword()) open("create");
      else if (lk.isLocked()) open("unlock");
      else lockNow();
    });
    $("#lockSet").addEventListener("click", function () { open("settings"); });

    // Kunci otomatis: hanya bila tidak ada perubahan yang belum disimpan.
    ["pointerdown", "keydown"].forEach(function (n) { document.addEventListener(n, function () { lastAct = Date.now(); }, true); });
    setInterval(function () {
      if (lk.hasPassword() && !lk.isLocked() && lk.autoLock() && Date.now() - lastAct > IDLE_MS && !st.isDirty() && !dlg.open) {
        lk.lock(); B.ui.render(); B.toast("Jadwal dikunci otomatis karena tidak ada aktivitas");
      }
    }, 15000);

    ui.apply();
  };
})(window.Bel);
