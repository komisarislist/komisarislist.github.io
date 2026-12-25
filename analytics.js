/* Analytics pengunjung KOMISARIS LIST — tanpa cookie, tanpa data pribadi.
 * Backend: Abacus (free counting API, CORS terbuka).
 * Yang dihitung: pageview, pengunjung unik (1 per browser per hari),
 * per halaman, klik tombol CTA, dan asal referrer (domain saja).
 * Tidak menyimpan IP, tidak menyimpan identitas, tidak ada cookie pihak ketiga.
 */
(function () {
  "use strict";
  if (location.protocol === "file:") return;

  var NS = "komisarislist.github.io";
  var API = "https://abacus.jasoncameron.dev/hit/" + NS + "/";
  var store = null;
  try { store = window.localStorage; } catch (e) {}

  // opt-out staf: buka situs dengan ?kl_off=1 sekali -> browser ini tidak dihitung lagi
  try {
    if (/[?&]kl_off=1/.test(location.search) && store) store.setItem("kl_off", "1");
    if (store && store.getItem("kl_off") === "1") return;
  } catch (e) {}

  function hit(key) {
    if (!key || key.length < 3 || key.length > 64) return;
    var url = API + encodeURIComponent(key);
    try {
      // GET sederhana lewat Image: tidak butuh CORS, tidak dibatalkan saat pindah halaman
      var img = new Image(1, 1);
      img.src = url + "?t=" + Date.now();
    } catch (e) {}
  }

  function pad(n) { return n < 10 ? "0" + n : "" + n; }

  var now = new Date();
  var tanggal = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  var jam = pad(now.getHours());

  // 1) pageview harian + total
  hit("d-" + tanggal);
  hit("total-pv");

  // 2) pengunjung unik: sekali per browser per hari, plus total
  if (store) {
    var kunci = "kl_v_" + tanggal;
    var sudah = false;
    try { sudah = store.getItem(kunci) === "1"; } catch (e) {}
    if (!sudah) {
      hit("dv-" + tanggal);
      hit("total-uv");
      // pernah datang di hari lain? kalau belum, dia pengunjung baru
      var pernah = false;
      try {
        for (var i = 0; i < store.length; i++) {
          var k = store.key(i);
          if (k && k.indexOf("kl_v_") === 0 && k !== kunci) { pernah = true; break; }
        }
      } catch (e) {}
      if (!pernah) hit("total-baru");
      try { store.setItem(kunci, "1"); } catch (e) {}
    }
  }

  // 3) jam (0-23) — untuk tahu jam ramai pengunjung
  hit("h-" + jam);

  // 4) halaman
  var hal = location.pathname.replace(/index\.html?$/i, "") || "/";
  hal = hal.replace(/^\/+|\/+$/g, "") || "beranda";
  hal = hal.replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 40);
  hit("p-" + hal);

  // 5) asal pengunjung (domain referrer saja)
  var ref = "";
  try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; } catch (e) {}
  if (ref && ref.indexOf("komisarislist") < 0) hit("ref-" + ref.replace(/[^A-Za-z0-9.-]/g, "-").slice(0, 48));
  else if (!ref) hit("ref-langsung");

  // 6) klik CTA (tombol beli / konsultasi) — event delegation, tanpa mengubah halaman
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    var el = t && t.closest ? t.closest("[data-cta]") : null;
    if (!el) return;
    var nama = (el.getAttribute("data-cta") || "lain").replace(/[^A-Za-z0-9_-]/g, "-").slice(0, 32);
    hit("cta-" + nama);
    hit("cta-semua");
  }, true);
})();
