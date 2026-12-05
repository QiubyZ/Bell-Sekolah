/* timefield.js: kolom jam 24 jam seperti pemilih waktu di Windows.
 *
 *  Pasang dengan memberi class "tf" pada <input type="text">. Cara kerja:
 *   - klik kolom: muncul daftar jam (tiap 5 menit) dan teksnya langsung terpilih
 *   - ketik angka: daftar otomatis loncat ke jam yang cocok (mis. "8" ke 08:00, "0835" ke 08:35)
 *   - tombol panah atas/bawah memilih dari daftar, Enter atau klik memastikan pilihan, Esc membatalkan
 *   - bebas mengetik menit apa pun (mis. 09:37); format 7, 07, 730, 0730, 7:30, 7.30 semua dikenali
 *   - nilai dipastikan saat Enter, Tab, atau klik di luar; format salah mengembalikan nilai semula
 *
 *  Saat nilai berubah, kolom mengirim event "change" (bubbles), sehingga kode lain cukup mendengar "change".
 *  Atribut data-next="#id" memindahkan fokus ke kolom itu setelah jam dipastikan.
 */
(function (B) {
  var STEP = 5;
  var times = [];
  for (var h = 0; h < 24; h++) for (var m = 0; m < 60; m += STEP) times.push((h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m);

  var pop, opts, cur = null, hi = -1, typed = false;

  function build() {
    pop = document.createElement("div");
    pop.id = "tfPop"; pop.className = "tf-pop"; pop.setAttribute("role", "listbox"); pop.hidden = true;
    times.forEach(function (t) {
      var d = document.createElement("div");
      d.className = "tf-opt"; d.setAttribute("role", "option"); d.dataset.t = t; d.textContent = t;
      pop.appendChild(d);
    });
    document.body.appendChild(pop);
    opts = Array.prototype.slice.call(pop.children);
  }

  /* "7" "07" "730" "0730" "7:30" "7.30" "07 30" menjadi "HH:MM", atau null bila tidak valid */
  function parse(text) {
    var s = String(text).trim().replace(/[.,;\s]+/g, ":"), h, mi, m;
    if (/^\d{1,2}:\d{1,2}$/.test(s)) { m = s.split(":"); h = +m[0]; mi = +m[1]; }
    else if (/^\d{1,2}$/.test(s)) { h = +s; mi = 0; }
    else if (/^\d{3}$/.test(s)) {
      if (+s.slice(0, 2) <= 23) return null;                        // "123" ambigu (12:3? 1:23?), jadi tidak ditebak
      h = +s[0]; mi = +s.slice(1);                                  // "730" = 7:30
    }
    else if (/^\d{4}$/.test(s)) { h = +s.slice(0, 2); mi = +s.slice(2); }
    else return null;
    if (h > 23 || mi > 59) return null;
    return (h < 10 ? "0" : "") + h + ":" + (mi < 10 ? "0" : "") + mi;
  }

  /* awalan teks "HH:M" dari apa yang sedang diketik, untuk mencari kecocokan di daftar */
  function prefix(text) {
    var s = String(text).trim(), hp, mp = "", d;
    if (s.indexOf(":") >= 0 || /[.,;\s]/.test(s)) {
      var parts = s.split(/[:.,;\s]+/); hp = parts[0]; mp = (parts[1] || "").slice(0, 2);
      if (!hp) return "";
      if (hp.length === 1) hp = "0" + hp;
      return hp.slice(0, 2) + ":" + mp;
    }
    d = s.replace(/\D/g, "");
    if (!d) return "";
    if (d.length === 1) return +d > 2 ? "0" + d + ":" : d;       // "8" = jam 08, "1" masih bisa 10..19
    if (d.length === 2) return d + ":";
    if (d.length === 3) return +d.slice(0, 2) <= 23 ? d.slice(0, 2) + ":" + d[2] : "0" + d[0] + ":" + d.slice(1);   // "093" = 09:3, "835" = 08:35
    return d.slice(0, 2) + ":" + d.slice(2, 4);
  }

  function indexFor(text) {
    var p = prefix(text), i, pad;
    if (!p) return -1;
    if (p.length >= 2 && +p.slice(0, 2) > 23) return -1;           // jam tidak mungkin
    if (p.length >= 4 && +p[3] > 5) return -1;                     // menit puluhan tidak mungkin
    for (i = 0; i < opts.length; i++) if (times[i].indexOf(p) === 0) return i;
    pad = p + "00:00".slice(p.length);                            // menit di luar kelipatan 5: ambil jam terdekat sesudahnya
    for (i = 0; i < times.length; i++) if (times[i] >= pad) return i;
    return times.length - 1;
  }

  function highlight(i, scroll) {
    if (hi >= 0 && opts[hi]) opts[hi].removeAttribute("aria-selected");
    hi = i;
    if (hi < 0 || !opts[hi]) return;
    opts[hi].setAttribute("aria-selected", "true");
    if (scroll !== false) pop.scrollTop = opts[hi].offsetTop - pop.clientHeight / 2 + opts[hi].offsetHeight / 2;
  }

  function position() {
    if (!cur) return;
    var r = cur.getBoundingClientRect(), maxH = 240, below = innerHeight - r.bottom, up = r.top > maxH + 12 && below < maxH + 12;
    pop.style.minWidth = Math.max(r.width, 110) + "px";
    pop.style.maxHeight = maxH + "px";
    pop.style.left = Math.max(8, Math.min(r.left, innerWidth - 120)) + "px";
    pop.style.top = (up ? r.top - maxH - 4 : r.bottom + 4) + "px";
    if (up) pop.style.top = Math.max(8, r.top - Math.min(maxH, pop.scrollHeight) - 4) + "px";
  }

  function open(input) {
    if (!pop) build();
    cur = input; typed = false;
    input.dataset.orig = input.value;
    input.setAttribute("aria-expanded", "true");
    pop.hidden = false;
    position();
    var v = parse(input.value);
    highlight(v ? indexFor(v) : -1);
    try { input.select(); } catch (e) {}
  }

  function close(input) {
    if (!pop || cur !== input) return;
    highlight(-1);
    pop.hidden = true; cur = null;
    input.setAttribute("aria-expanded", "false");
  }

  function setValue(input, v) {
    var changed = v !== input.dataset.orig;
    input.value = v; input.dataset.orig = v;
    if (changed) input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  // Pastikan teks yang diketik; kalau tidak valid kembalikan ke nilai semula.
  function commit(input) {
    var v = parse(input.value);
    // Belum lengkap (mis. "123"): pakai tebakan yang sedang disorot di daftar, seperti isian otomatis.
    if (!v && typed && hi >= 0 && input.value.trim() !== "") v = times[hi];
    if (v) setValue(input, v);
    else {
      input.value = input.dataset.orig || "";
      if (B.toast && String(input.value) !== "") B.toast("Jam tidak dikenali. Contoh yang benar: 07:30 atau 730");
    }
  }

  function finish(input, goNext) {
    commit(input); close(input);
    var next = goNext && input.dataset.next && document.querySelector(input.dataset.next);
    if (next) next.focus(); else if (goNext) input.blur();
  }

  /* ---------- event ---------- */
  // Event "change" asli dari browser (nilai mentah seperti "0937") dibuang; yang dipakai hanya milik kita.
  document.addEventListener("change", function (e) {
    if (e.target.classList && e.target.classList.contains("tf") && e.isTrusted) e.stopImmediatePropagation();
  }, true);

  document.addEventListener("focusin", function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains("tf") && cur !== t) open(t);
  });
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains("tf") && cur !== t) open(t);
  });
  document.addEventListener("focusout", function (e) {
    var t = e.target;
    if (t.classList && t.classList.contains("tf") && cur === t) { commit(t); close(t); }
  });
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!(t.classList && t.classList.contains("tf")) || cur !== t) return;
    typed = true;
    highlight(indexFor(t.value));
  });
  document.addEventListener("keydown", function (e) {
    var t = e.target;
    if (!(t.classList && t.classList.contains("tf"))) return;
    if (cur !== t) open(t);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      var base = hi >= 0 ? hi : (parse(t.value) ? indexFor(parse(t.value)) : 0);
      var n = Math.max(0, Math.min(opts.length - 1, base + (e.key === "ArrowDown" ? 1 : -1)));
      highlight(n); t.value = times[n]; typed = false;
      try { t.select(); } catch (err) {}
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (!parse(t.value) && hi >= 0) t.value = times[hi];
      finish(t, true);
    } else if (e.key === "Escape") {
      if (!pop.hidden) { e.preventDefault(); e.stopPropagation(); t.value = t.dataset.orig || ""; close(t); }
    }
  });
  // Klik pada daftar: mousedown ditahan agar kolom tidak kehilangan fokus sebelum nilai dipilih.
  document.addEventListener("mousedown", function (e) {
    var o = e.target.closest && e.target.closest(".tf-opt");
    if (!o) return;
    e.preventDefault();
    if (cur) { cur.value = o.dataset.t; finish(cur, true); }
  });
  window.addEventListener("scroll", function (e) { if (cur && !(pop && pop.contains(e.target))) position(); }, true);
  window.addEventListener("resize", position);

  B.timefield = { parse: parse, prefix: prefix };
})(window.Bel);
