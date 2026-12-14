/* dapur.js — tab "Dapur Python": menjalankan Python (Pyodide) langsung di peramban. */
(function () {
  "use strict";
  var App = window.App, S = App.S;
  var VERSI_PYODIDE = "314.0.8";
  var URL_PYODIDE = "https://cdn.jsdelivr.net/pyodide/v" + VERSI_PYODIDE + "/full/";
  var WARNA = ["#5cc8ff", "#b99cff", "#4fd18b", "#ff6b6b", "#ffb547"];
  var py = null, sedangMuat = false, hasilKurva = [];

  var KEPALA = "# Parameter dari simulator (otomatis diisi saat Jalankan):\n#   k, b, aR, P, u1, u2, h_jam\n" +
    "import numpy as np\nfrom transit import fluks, durasi, densitas_bintang\n\n";
  var CONTOH = {
    "Kurva cahaya dasar": KEPALA +
      "t = np.linspace(-h_jam, h_jam, 200)           # waktu (jam) dari tengah transit\n" +
      "fase = 2*np.pi*(t/24)/P                        # sudut orbit (radian)\n" +
      "z = np.sqrt((aR*np.sin(fase))**2 + (b*np.cos(fase))**2)   # jarak proyeksi\n" +
      "F = np.array([fluks(zz, k, u1, u2) for zz in z])\n\n" +
      "T14, T23 = durasi(P, aR, k, b)\n" +
      "print(f\"Kedalaman model : {(1-F.min())*1e6:.0f} ppm\")\n" +
      "print(f\"k kuadrat       : {k**2*1e6:.0f} ppm\")\n" +
      "print(f\"T14 = {T14*24:.2f} jam, T23 = {T23*24:.2f} jam\")\n" +
      "print(f\"Densitas bintang: {densitas_bintang(P, aR):.2f} g/cm^3\")\n\n" +
      "# 'hasil' digambar di grafik: daftar (label, waktu, fluks)\n" +
      "hasil = [(\"Python\", t, F)]\n",
    "Efek limb darkening": KEPALA +
      "t = np.linspace(-h_jam, h_jam, 200)\n" +
      "fase = 2*np.pi*(t/24)/P\n" +
      "z = np.sqrt((aR*np.sin(fase))**2 + (b*np.cos(fase))**2)\n\n" +
      "hasil = []\n" +
      "for koef in [0.0, 0.3, 0.6, 0.9]:\n" +
      "    F = np.array([fluks(zz, k, koef, 0.0) for zz in z])\n" +
      "    print(f\"u1 = {koef:.1f}: kedalaman {(1-F.min())*1e6:.0f} ppm\")\n" +
      "    hasil.append((f\"u1 = {koef}\", t, F))\n",
    "Rumus sendiri: tanpa limb darkening": KEPALA +
      "# Tanpa limb darkening, cahaya yang hilang = luas irisan dua lingkaran / luas cakram bintang.\n" +
      "# Coba tulis sendiri rumus luas irisannya, lalu bandingkan dengan fluks() berjari-jari cincin.\n" +
      "def irisan(z, k):\n" +
      "    if z >= 1 + k: return 0.0                     # tidak bersentuhan\n" +
      "    if z <= 1 - k: return np.pi * k**2             # planet seluruhnya di dalam cakram\n" +
      "    k0 = np.arccos((k**2 + z**2 - 1) / (2*k*z))   # sudut di pusat planet\n" +
      "    k1 = np.arccos((1 - k**2 + z**2) / (2*z))     # sudut di pusat bintang\n" +
      "    return k**2*k0 + k1 - 0.5*np.sqrt(max(0.0, 4*z**2 - (1 + z**2 - k**2)**2))\n\n" +
      "t = np.linspace(-h_jam, h_jam, 200)\n" +
      "fase = 2*np.pi*(t/24)/P\n" +
      "z = np.sqrt((aR*np.sin(fase))**2 + (b*np.cos(fase))**2)\n" +
      "F_rumus = np.array([1 - irisan(zz, k)/np.pi for zz in z])\n" +
      "F_cincin = np.array([fluks(zz, k, 0, 0) for zz in z])\n" +
      "print(f\"Selisih terbesar: {np.max(np.abs(F_rumus - F_cincin))*1e6:.3f} ppm\")\n" +
      "hasil = [(\"rumus irisan\", t, F_rumus), (\"metode cincin\", t, F_cincin)]\n",
    "Data berderau dan SNR": KEPALA +
      "from transit import snr_deteksi, buat_observasi\n" +
      "cdpp = 60     # derau fotometri 6,5 jam (ppm); ubah lalu jalankan lagi\n\n" +
      "sn = snr_deteksi(k, b, aR, P, u1, u2, cdpp)\n" +
      "print(f\"Kedalaman {sn['dalam']*1e6:.0f} ppm, T14 {sn['T14_jam']:.2f} jam, {sn['n_transit']} transit dalam 4 tahun\")\n" +
      "print(f\"SNR = {sn['snr']:.1f} -> {'terdeteksi' if sn['snr'] >= 7.1 else 'tidak terdeteksi'} (ambang 7,1)\")\n\n" +
      "obs = buat_observasi(k, b, aR, P, u1, u2, cdpp, biji=1, h=h_jam)   # sama dengan data di Simulator\n" +
      "hasil = []\n" +
      "if obs:\n" +
      "    B = obs['bin']\n" +
      "    print(f\"Derau per titik {obs['sig']*1e6:.0f} ppm; derau per bin {B['s'][0]*1e6:.1f} ppm\")\n" +
      "    hasil = [(f\"data dibin, CDPP {cdpp} ppm\", B['t'], B['f'])]\n",
    "Hukum Kepler III dan densitas": KEPALA +
      "G = 6.674e-11\n" +
      "for nama, rho in [(\"katai merah\", 10.0), (\"Matahari\", 1.41), (\"raksasa\", 0.05)]:\n" +
      "    aR_ = (G*rho*1000*(P*86400)**2/(3*np.pi))**(1/3)   # a/R* dari densitas\n" +
      "    T14_, _ = durasi(P, aR_, k, min(b, 0.5))\n" +
      "    print(f\"{nama:12s} rho={rho:5.2f} g/cm^3 -> a/R* = {aR_:7.2f}, T14 = {T14_*24:6.2f} jam, p_transit = {100*(1+k)/aR_:.2f}%\")\n" +
      "print()\nprint(f\"Parameter simulator sekarang memberi rho = {densitas_bintang(P, aR):.2f} g/cm^3\")\n"
  };

  var el = function (id) { return document.getElementById(id); };
  var pilih = el("contoh-kode"), kode = el("kode"), keluaran = el("keluaran");
  Object.keys(CONTOH).forEach(function (n) { var o = document.createElement("option"); o.value = o.textContent = n; pilih.appendChild(o); });
  try { kode.value = localStorage.getItem("labtransit-kode") || CONTOH[pilih.value]; } catch (e) { kode.value = CONTOH[pilih.value]; }
  pilih.onchange = function () { kode.value = CONTOH[pilih.value]; simpan(); };
  kode.addEventListener("input", simpan);
  kode.addEventListener("keydown", function (e) {
    if (e.key === "Tab") { e.preventDefault(); var s = kode.selectionStart; kode.setRangeText("    ", s, kode.selectionEnd, "end"); }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); jalankan(); }
  });
  function simpan() { try { localStorage.setItem("labtransit-kode", kode.value); } catch (e) {} }
  el("tbl-reset-kode").onclick = function () { kode.value = CONTOH[pilih.value]; simpan(); };
  el("tbl-ambil-param").onclick = function () { tulis("Parameter: " + teksParam() + "\n"); App.toast("Parameter simulator dipakai saat Jalankan"); };
  el("tbl-lihat-transit").onclick = function () { keluaran.textContent = window.DATA_TERTANAM.transit_py; };

  function teksParam() {
    return "k=" + +S.k.toPrecision(5) + ", b=" + +S.b.toPrecision(5) + ", aR=" + +S.aR.toPrecision(5) + ", P=" + +S.P.toPrecision(6) +
      ", u1=" + +S.u1.toPrecision(3) + ", u2=" + +S.u2.toPrecision(3);
  }
  function tulis(t) { keluaran.textContent += t; keluaran.scrollTop = keluaran.scrollHeight; }
  function bilah(x, teks) { el("bilah-py").style.width = (x * 100) + "%"; el("status-py").textContent = teks; }

  function muatSkrip(src) {
    return new Promise(function (ok, gagal) {
      var s = document.createElement("script"); s.src = src; s.onload = ok;
      s.onerror = function () { gagal(new Error("Gagal mengunduh " + src)); }; document.head.appendChild(s);
    });
  }

  function muatPython() {
    if (py || sedangMuat) return Promise.resolve(py);
    sedangMuat = true; el("tbl-muat-py").disabled = true;
    if (navigator.deviceMemory && navigator.deviceMemory < 2) tulis("Peringatan: memori perangkat kecil; Python mungkin lambat.\n");
    bilah(0.1, "Mengunduh Pyodide (sekitar 15 MB, hanya sekali)…");
    return muatSkrip(URL_PYODIDE + "pyodide.js")
      .then(function () { bilah(0.4, "Menyiapkan Python…"); return window.loadPyodide({ indexURL: URL_PYODIDE }); })
      .then(function (p) {
        py = p;
        py.setStdout({ batched: function (s) { tulis(s + "\n"); } });
        py.setStderr({ batched: function (s) { tulis(s + "\n"); } });
        bilah(0.7, "Memuat NumPy…");
        return py.loadPackage("numpy");
      })
      .then(function () {
        py.FS.writeFile("/home/pyodide/transit.py", window.DATA_TERTANAM.transit_py);
        return py.runPythonAsync("import sys, numpy; print('Python', sys.version.split()[0], '| NumPy', numpy.__version__, '| siap.')");
      })
      .then(function () {
        bilah(1, "Python siap. Tekan Jalankan (atau Ctrl+Enter).");
        el("tbl-jalankan").disabled = false; el("tbl-muat-py").textContent = "Python siap"; sedangMuat = false;
        return py;
      })
      .catch(function (e) {
        sedangMuat = false; el("tbl-muat-py").disabled = false;
        bilah(0, "Python gagal dimuat. Periksa koneksi internet untuk unduhan pertama, atau pakai notebook Colab.");
        tulis(String(e) + "\n");
      });
  }
  el("tbl-muat-py").onclick = muatPython;

  function jalankan() {
    if (!py) { muatPython(); return; }
    keluaran.textContent = "";
    var g = py.globals;
    ["k", "b", "aR", "P", "u1", "u2"].forEach(function (n) { g.set(n, S[n]); });
    g.set("h_jam", App.jendelaJam());
    try { g.delete("hasil"); } catch (e) {}
    el("tbl-jalankan").disabled = true;
    var t0 = performance.now();
    py.runPythonAsync(kode.value).then(function () {
      tulis("(selesai dalam " + Math.round(performance.now() - t0) + " ms)\n");
      ambilHasil();
    }).catch(function (e) {
      var pesan = String(e.message || e).split("\n");
      tulis("Galat Python:\n" + pesan.slice(-3).join("\n") + "\n");
    }).finally(function () { el("tbl-jalankan").disabled = false; });
  }
  el("tbl-jalankan").onclick = jalankan;

  function ambilHasil() {
    hasilKurva = [];
    if (!py.globals.has("hasil")) return;
    var h = py.globals.get("hasil");
    var js = h.toJs ? h.toJs({ create_proxies: false }) : h;
    if (h.destroy) h.destroy();
    (js || []).forEach(function (x, i) {
      if (!x || x.length < 3) return;
      hasilKurva.push({ label: String(x[0]), t: Array.from(x[1]), f: Array.from(x[2]), warna: WARNA[i % WARNA.length] });
    });
    // bandingkan dengan simulator JavaScript bila waktunya sama
    var k = App.kurvaSekarang();
    if (hasilKurva.length && k) {
      var a = hasilKurva[0], maks = 0, F = window.Fisika;
      for (var i = 0; i < a.t.length; i++) {
        var pos = F.jarakProyeksi(2 * Math.PI * (a.t[i] / 24) / S.P, S.aR, S.b);
        var fj = pos.depan ? F.fluks(pos.z, S.k, S.u1, S.u2, 300) : 1;
        maks = Math.max(maks, Math.abs(fj - a.f[i]));
      }
      if (/Kurva cahaya dasar/.test(pilih.value)) tulis("Selisih terbesar Python vs JavaScript: " + (maks * 1e6).toFixed(4) + " ppm\n");
    }
  }

  new p5(function (p) {
    var w = 600, h = 340;
    function ukur() { var e = el("kanvas-py"); w = Math.max(280, e.clientWidth || 600); h = Math.round(w * 0.58); }
    p.setup = function () { ukur(); p.createCanvas(w, h).parent("kanvas-py"); p.frameRate(10); };
    p.windowResized = function () { ukur(); p.resizeCanvas(w, h); };
    p.draw = function () {
      if (!el("hal-dapur").classList.contains("tampil")) return;
      var k = App.kurvaSekarang(), d = [];
      if (k) d.push({ t: k.t, f: k.f, warna: App.WARNA.bin, putus: true, tebal: 1.4, label: "JavaScript" });
      d = d.concat(hasilKurva);
      var hj = App.jendelaJam();
      App.gambarKurva(p, w, h, d, { tmin: -hj, tmax: hj });
    };
  });
  window.addEventListener("tab", function (e) { if (e.detail === "dapur") setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 30); });
})();
