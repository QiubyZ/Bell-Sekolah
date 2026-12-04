/* ui.js: tampilan dan tombol-tombol. Tidak ada logika jadwal di sini,
 * hanya menggambar data dari Bel.store dan mengubahnya lewat klik pengguna.
 *
 *  Bel.ui.init() dipanggil sekali oleh app.js.
 */
(function (B) {
  var u = B.util, st = B.store, $ = u.$, esc = u.esc, pad = u.pad;
  var DAYS = u.DAYS, BUILTIN = u.BUILTIN;
  var ui = B.ui = {};
  // true = sedang terkunci dan aksi harus dibatalkan (lihat lockui.js)
  function locked() { return B.lockui && B.lockui.guard(); }

  /* ---------- Pemberitahuan kecil ---------- */
  var toastT;
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2800);
  }
  B.toast = toast;

  /* ---------- Jam, bel berikutnya, jadwal hari ini ---------- */
  function renderClock(now) {
    $("#clock").textContent = pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
    $("#date").textContent = now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function renderNext(now) {
    var n = B.scheduler.nextBell(now), el = $("#next");
    if (!n) { el.innerHTML = '<div class="k">Bel berikutnya</div><div class="v">Tidak ada bel terjadwal</div>'; return; }
    var s = Math.max(0, Math.round((n.dt - now) / 1000));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    var cd = h > 0 ? h + " jam " + pad(m) + " mnt" : m + " mnt " + pad(sec) + " dtk";
    var when = n.off === 0 ? "hari ini" : n.off === 1 ? "besok" : u.DAYNAMES[n.dt.getDay()];
    el.innerHTML = '<div class="k">Bel berikutnya</div><div class="v">' + esc(n.it.label || "Bel") + "</div>" +
      '<div class="c">' + esc(n.it.time) + " " + when + " · dalam " + cd + '</div>' +
      '<div class="muted">' + esc(st.soundName(n.it.sound)) + ", " + n.it.repeat + "x</div>";
  }
  function renderToday() {
    var now = new Date(), p = st.profile(st.saved, st.saved.activeId), ul = $("#today");
    $("#activeName").textContent = p ? "Profil aktif: " + p.name : "";
    if (!p) { ul.innerHTML = ""; return; }
    var hm = pad(now.getHours()) + ":" + pad(now.getMinutes());
    var list = B.scheduler.todayItems(now);
    if (!list.length) {
      ul.innerHTML = '<li class="muted" style="display:block">Tidak ada bel untuk hari ' + u.DAYNAMES[now.getDay()] + " pada profil ini.</li>";
      return;
    }
    var nxt = list.filter(function (i) { return i.time > hm; })[0];
    ul.innerHTML = list.map(function (i) {
      var cls = i.time <= hm ? "past" : (nxt && nxt.id === i.id ? "nx" : "");
      return '<li class="' + cls + '"><span class="tm">' + i.time + "</span><span>" + esc(i.label || "Bel") + "</span>" +
        '<span class="muted">' + esc(st.soundName(i.sound)) + (i.repeat > 1 ? " ×" + i.repeat : "") + "</span></li>";
    }).join("");
  }
  function renderStatus() {
    var on = B.audio.isRunning();
    $("#status").classList.toggle("on", on);
    $("#statusTxt").textContent = on ? "Bel aktif. Biarkan tab ini terbuka" : "Bel belum aktif. Klik untuk mengaktifkan";
  }
  function renderRinging(label) {
    $("#ringing").hidden = !label;
    if (label) $("#ringTxt").textContent = "Berbunyi: " + label;
  }

  /* ---------- Daftar profil dan editor jadwal ---------- */
  function soundOptions(sel) {
    return BUILTIN.concat(st.state.sounds).map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === sel ? " selected" : "") + ">" + esc(s.name) + "</option>";
    }).join("");
  }
  function rowHtml(it) {
    var id = it.id;
    return '<article class="row' + (it.on ? "" : " off") + '" data-id="' + id + '">' +
      '<div class="r1"><input class="t" id="t-' + id + '" type="time" value="' + it.time + '" aria-label="Jam bel">' +
      '<input class="l" id="l-' + id + '" type="text" value="' + esc(it.label) + '" placeholder="Nama bel, mis. Masuk kelas" aria-label="Nama bel">' +
      '<label class="sw"><input class="on" id="o-' + id + '" type="checkbox"' + (it.on ? " checked" : "") + "><span>Aktif</span></label></div>" +
      '<div class="r2"><div class="days" role="group" aria-label="Hari">' +
      DAYS.map(function (d) { return '<button type="button" class="chip" data-d="' + d.d + '" aria-pressed="' + (it.days.indexOf(d.d) >= 0) + '">' + d.n + "</button>"; }).join("") +
      '</div><span class="grow"></span>' +
      '<select class="s" id="s-' + id + '" aria-label="Jenis suara">' + soundOptions(it.sound) + "</select>" +
      '<select class="rp" id="r-' + id + '" aria-label="Jumlah bunyi">' +
      [1, 2, 3, 5].map(function (n) { return '<option value="' + n + '"' + (n === it.repeat ? " selected" : "") + ">" + n + "x bunyi</option>"; }).join("") + "</select>" +
      '<button type="button" class="btn sm pv">Coba</button><button type="button" class="btn sm danger del">Hapus</button></div></article>';
  }
  function renderProfiles() {
    $("#plist").innerHTML = st.state.profiles.map(function (p) {
      return '<button type="button" class="pitem" data-id="' + p.id + '" aria-current="' + (p.id === st.viewId) + '">' +
        '<span><span class="n">' + esc(p.name) + '</span><br><span class="m">' + p.items.length + " bel</span></span>" +
        (p.id === st.saved.activeId ? '<span class="badge">Aktif</span>' : "") + "</button>";
    }).join("");
  }
  function renderDirty() {
    var d = st.isDirty();
    $("#savebar").classList.toggle("dirty", d);
    $("#saveTxt").textContent = d ? "Ada perubahan yang belum disimpan" : "Semua perubahan tersimpan";
    $("#revert").hidden = !d;
    $("#save").disabled = !d;
  }
  function renderEditor() {
    var p = st.viewProfile();
    $("#pname").value = p.name;
    $("#rows").innerHTML = p.items.length
      ? p.items.map(rowHtml).join("")
      : '<div class="empty">Belum ada bel di profil ini. Klik "Tambah bel" untuk membuat yang pertama.</div>';
    renderProfiles();
    renderDirty();
    var isActive = st.saved.activeId === p.id;
    $("#activate").disabled = isActive && st.state.activeId === p.id;
    $("#activate").textContent = isActive ? "Profil ini sedang aktif" : "Jadikan profil aktif";
    $("#delProfile").disabled = st.state.profiles.length < 2;
    if (B.lockui) B.lockui.apply();
  }
  function renderSounds() {
    var h = '<div class="sub-h" style="margin-top:0">Bawaan</div>' + BUILTIN.map(function (s) {
      return '<div class="srow"><span class="n">' + esc(s.name) + '</span><span class="acts"><button type="button" class="btn sm sp" data-id="' + s.id + '">Putar</button></span></div>';
    }).join("");
    h += '<div class="sub-h">Suara saya</div>';
    h += st.state.sounds.length ? st.state.sounds.map(function (s) {
      return '<div class="srow"><span class="n">' + esc(s.name) + '</span><span class="acts"><button type="button" class="btn sm sp" data-id="' + s.id + '">Putar</button><button type="button" class="btn sm danger sd" data-id="' + s.id + '">Hapus</button></span></div>';
    }).join("") : '<div class="muted">Belum ada. Unggah file suara Anda di bawah.</div>';
    $("#sounds").innerHTML = h;
    if (B.lockui) B.lockui.apply();
  }
  function renderBackup() { $("#backup").value = JSON.stringify({ activeId: st.saved.activeId, profiles: st.saved.profiles }); }
  function renderAll() { renderEditor(); renderSounds(); renderToday(); renderBackup(); }

  /* ---------- Tombol hari massal ---------- */
  var bulk = [1, 2, 3, 4, 5];
  function renderBulk() {
    $("#bulkDays").innerHTML = DAYS.map(function (d) {
      return '<button type="button" class="chip" data-d="' + d.d + '" aria-pressed="' + (bulk.indexOf(d.d) >= 0) + '">' + d.n + "</button>";
    }).join("");
  }

  /* ---------- Aksi: simpan dan profil ---------- */
  function save() {
    if (locked()) return;
    toast(st.save() ? "Jadwal disimpan" : "Gagal menyimpan: penyimpanan browser diblokir");
    renderAll();
  }
  function bindProfiles() {
    $("#save").addEventListener("click", save);
    $("#revert").addEventListener("click", function () {
      if (locked()) return;
      st.state = u.clone(st.saved);
      if (!st.profile(st.state, st.viewId)) st.viewId = st.state.activeId;
      renderAll(); toast("Perubahan dibatalkan");
    });
    $("#pname").addEventListener("input", function (e) { if (locked()) return; st.viewProfile().name = e.target.value; renderProfiles(); renderDirty(); });
    $("#addProfile").addEventListener("click", function () {
      if (locked()) return;
      var p = { id: u.uid(), name: "Profil baru", items: [] };
      st.state.profiles.push(p); st.viewId = p.id; renderEditor(); $("#pname").focus(); $("#pname").select();
    });
    $("#dup").addEventListener("click", function () {
      if (locked()) return;
      var src = st.viewProfile(), p = u.clone(src);
      p.id = u.uid(); p.name = src.name + " (salinan)";
      p.items.forEach(function (i) { i.id = u.uid(); });
      st.state.profiles.push(p); st.viewId = p.id; renderEditor(); toast("Profil diduplikat. Ubah lalu simpan.");
    });
    var delArmed = false;
    $("#delProfile").addEventListener("click", function (e) {
      if (locked()) return;
      if (st.state.profiles.length < 2) return;
      if (!delArmed) {
        delArmed = true; e.target.textContent = "Klik lagi untuk menghapus";
        setTimeout(function () { delArmed = false; e.target.textContent = "Hapus profil"; }, 3000);
        return;
      }
      delArmed = false; e.target.textContent = "Hapus profil";
      st.state.profiles = st.state.profiles.filter(function (p) { return p.id !== st.viewId; });
      if (!st.profile(st.state, st.state.activeId)) st.state.activeId = st.state.profiles[0].id;
      st.viewId = st.state.profiles[0].id; renderEditor(); toast("Profil dihapus. Klik Simpan untuk menetapkan.");
    });
    $("#activate").addEventListener("click", function () {
      // Saat terkunci, ganti profil aktif hanya boleh bila diizinkan di pengaturan kunci.
      if (B.lock.isLocked() && !B.lock.allowSwitch()) { locked(); return; }
      st.state.activeId = st.viewId;
      if (st.profile(st.saved, st.viewId)) {
        // Profil sudah tersimpan: cukup ganti yang aktif, draft lain tidak ikut tersimpan.
        st.saved.activeId = st.viewId;
        if (!st.persist()) toast("Gagal menyimpan: penyimpanan browser diblokir");
        else toast("Profil aktif: " + st.viewProfile().name);
      } else { save(); toast("Disimpan dan diaktifkan"); }
      renderAll();
    });
    $("#plist").addEventListener("click", function (e) {
      var b = e.target.closest(".pitem"); if (!b) return;
      st.viewId = b.dataset.id; renderEditor();
    });
  }

  /* ---------- Aksi: baris bel ---------- */
  function findItem(el) {
    var r = el.closest(".row"); if (!r) return null;
    return st.viewProfile().items.filter(function (i) { return i.id === r.dataset.id; })[0];
  }
  function bindRows() {
    $("#addBell").addEventListener("click", function () {
      if (locked()) return;
      var p = st.viewProfile(), last = p.items.length ? p.items[p.items.length - 1] : null;
      var it = B.model.item("07:00", "", last ? last.days.slice() : B.model.WD.slice(), last ? last.sound : "b:klasik", 1);
      p.items.push(it); st.sortItems(p); renderEditor();
      var inp = $("#l-" + it.id); if (inp) { inp.focus(); inp.scrollIntoView({ block: "center" }); }
    });

    $("#bulkDays").addEventListener("click", function (e) {
      var c = e.target.closest(".chip"); if (!c) return;
      if (locked()) return;
      var d = +c.dataset.d, i = bulk.indexOf(d);
      if (i >= 0) bulk.splice(i, 1); else bulk.push(d);
      renderBulk();
    });
    $("#bulkApply").addEventListener("click", function () {
      if (locked()) return;
      if (!bulk.length) { toast("Pilih minimal satu hari"); return; }
      st.viewProfile().items.forEach(function (i) { i.days = bulk.slice(); });
      renderEditor(); toast("Hari diterapkan ke semua bel");
    });

    var rows = $("#rows");
    rows.addEventListener("input", function (e) {
      if (!e.target.classList.contains("l")) return;
      if (locked()) return;
      var it = findItem(e.target); if (it) { it.label = e.target.value; renderDirty(); }
    });
    rows.addEventListener("change", function (e) {
      if (locked()) return;
      var it = findItem(e.target); if (!it) return;
      var c = e.target.classList;
      if (c.contains("t")) { if (e.target.value) it.time = e.target.value; st.sortItems(st.viewProfile()); renderEditor(); return; }
      if (c.contains("on")) { it.on = e.target.checked; e.target.closest(".row").classList.toggle("off", !it.on); }
      if (c.contains("s")) it.sound = e.target.value;
      if (c.contains("rp")) it.repeat = +e.target.value;
      renderDirty();
    });
    rows.addEventListener("click", function (e) {
      var it = findItem(e.target); if (!it) return;
      if (!e.target.closest(".pv") && locked()) return; // tombol Coba tetap boleh saat terkunci
      var chip = e.target.closest(".chip");
      if (chip) {
        var d = +chip.dataset.d, i = it.days.indexOf(d);
        if (i >= 0) it.days.splice(i, 1); else it.days.push(d);
        chip.setAttribute("aria-pressed", String(i < 0)); renderDirty(); return;
      }
      if (e.target.closest(".pv")) { B.audio.ensure(); renderStatus(); B.audio.ring(it.sound, it.repeat, it.label || "Tes bel"); return; }
      var del = e.target.closest(".del");
      if (del) {
        if (!del.dataset.armed) {
          del.dataset.armed = "1"; del.textContent = "Yakin?";
          setTimeout(function () { del.dataset.armed = ""; del.textContent = "Hapus"; }, 2500);
          return;
        }
        var p = st.viewProfile(); p.items = p.items.filter(function (x) { return x.id !== it.id; }); renderEditor();
      }
    });
  }

  /* ---------- Aksi: suara ---------- */
  async function addFile(f) {
    if (!f || locked()) return;
    if (f.type.indexOf("audio") !== 0 && !/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name)) { toast("File harus berupa suara (mp3, wav, ogg)"); return; }
    if (f.size > 8 * 1024 * 1024) { toast("File terlalu besar. Maksimal 8 MB"); return; }
    var id = u.uid(), name = f.name.replace(/\.[^.]+$/, "").slice(0, 40) || "Suara saya";
    var ok = await B.files.put({ id: id, name: name, blob: f });
    if (!ok) $("#idbWarn").hidden = false;
    var meta = { id: "c:" + id, name: name };
    st.state.sounds.push(meta); st.saved.sounds.push(u.clone(meta));
    st.persist(); renderAll(); toast('Suara "' + name + '" ditambahkan');
  }
  function bindSounds() {
    $("#sounds").addEventListener("click", function (e) {
      var sp = e.target.closest(".sp");
      if (sp) { B.audio.ensure(); renderStatus(); B.audio.ring(sp.dataset.id, 1, st.soundName(sp.dataset.id)); return; }
      var sd = e.target.closest(".sd");
      if (!sd) return;
      if (locked()) return;
      if (!sd.dataset.armed) {
        sd.dataset.armed = "1"; sd.textContent = "Yakin?";
        setTimeout(function () { sd.dataset.armed = ""; sd.textContent = "Hapus"; }, 2500);
        return;
      }
      var id = sd.dataset.id;
      B.audio.stopAll(); B.files.del(id.slice(2));
      [st.state, st.saved].forEach(function (s) {
        s.sounds = s.sounds.filter(function (x) { return x.id !== id; });
        s.profiles.forEach(function (p) { p.items.forEach(function (i) { if (i.sound === id) i.sound = "b:klasik"; }); });
      });
      st.persist(); renderAll(); toast("Suara dihapus");
    });
    $("#pick").addEventListener("click", function () { $("#file").click(); });
    $("#file").addEventListener("change", function (e) { addFile(e.target.files[0]); e.target.value = ""; });
    var drop = $("#drop");
    ["dragenter", "dragover"].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add("over"); }); });
    ["dragleave", "drop"].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.remove("over"); }); });
    drop.addEventListener("drop", function (e) { addFile(e.dataTransfer.files[0]); });
  }

  /* ---------- Aksi: volume, status, cadangan ---------- */
  function bindMisc() {
    var volT;
    $("#vol").value = st.state.volume;
    $("#volTxt").textContent = Math.round(st.state.volume * 100) + "%";
    $("#vol").addEventListener("input", function (e) {
      var v = +e.target.value;
      st.state.volume = v; st.saved.volume = v;
      $("#volTxt").textContent = Math.round(v * 100) + "%";
      B.audio.setVolume(v);
      clearTimeout(volT); volT = setTimeout(st.persist, 300);
    });

    $("#status").addEventListener("click", B.audio.activate);
    $("#stopBtn").addEventListener("click", B.audio.stopAll);
    document.addEventListener("pointerdown", function () { if (!B.audio.isRunning()) B.audio.activate(); });
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && B.audio.hasContext()) B.audio.activate(); });

    $("#copyBackup").addEventListener("click", function () {
      var ta = $("#backup");
      function fallback() { ta.select(); toast("Teks terpilih. Tekan Ctrl+C untuk menyalin"); }
      try { navigator.clipboard.writeText(ta.value).then(function () { toast("Cadangan disalin"); }, fallback); } catch (e) { fallback(); }
    });
    $("#restoreBackup").addEventListener("click", function () {
      if (locked()) return;
      try {
        var o = JSON.parse($("#backup").value);
        if (!o || !Array.isArray(o.profiles) || !o.profiles.length) throw new Error("tidak valid");
        var okSounds = BUILTIN.concat(st.state.sounds).map(function (s) { return s.id; });
        o.profiles.forEach(function (p) {
          p.id = p.id || u.uid(); p.name = String(p.name || "Profil");
          p.items = (p.items || []).map(function (i) {
            return {
              id: u.uid(), time: /^\d\d:\d\d$/.test(i.time) ? i.time : "07:00", label: String(i.label || ""),
              days: (i.days || []).filter(function (d) { return d >= 0 && d <= 6; }),
              sound: okSounds.indexOf(i.sound) >= 0 ? i.sound : "b:klasik",
              repeat: [1, 2, 3, 5].indexOf(i.repeat) >= 0 ? i.repeat : 1, on: i.on !== false
            };
          });
        });
        st.state.profiles = o.profiles;
        st.state.activeId = st.profile(st.state, o.activeId) ? o.activeId : o.profiles[0].id;
        st.viewId = st.state.activeId;
        renderAll(); toast("Dipulihkan. Klik Simpan untuk menetapkan.");
      } catch (e) { toast("Teks cadangan tidak valid"); }
    });

    window.addEventListener("beforeunload", function (e) { if (st.isDirty()) { e.preventDefault(); e.returnValue = ""; } });
  }

  /* ---------- Mulai ---------- */
  ui.render = renderAll;
  ui.init = function () {
    // Sambungkan mesin suara dan penjadwal ke layar.
    B.audio.hooks.ringing = renderRinging;
    B.audio.hooks.status = renderStatus;
    B.scheduler.hooks.tick = function (now) { renderClock(now); renderNext(now); };
    B.scheduler.hooks.minute = renderToday;
    B.scheduler.hooks.fired = function (hm, it) {
      $("#lastRing").textContent = "Terakhir berbunyi: " + hm + (it.label ? " " + it.label : "");
    };

    bindProfiles(); bindRows(); bindSounds(); bindMisc();
    renderBulk(); renderAll(); renderStatus();
    if (!st.storageOk) toast("Penyimpanan browser diblokir. Jadwal tidak akan tersimpan.");
  };
})(window.Bel);
