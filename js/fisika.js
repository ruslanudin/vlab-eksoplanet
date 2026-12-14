/*
 * fisika.js — mesin hitung Virtual Lab: Eksoplanet.
 * Berisi rumus transit (Bab 2 tesis: Seager & Mallén-Ornelas 2003; Winn 2010;
 * Mandel & Agol 2002) tanpa ketergantungan gambar, sehingga bisa diuji di Node.js
 * dan sama persis dengan versi Python (py/transit.py dan notebook Colab).
 *
 * Satuan: jarak dalam radius bintang (R⋆), waktu dalam hari kecuali disebut lain.
 */
(function (global) {
  "use strict";

  var G = 6.674e-11;          // konstanta gravitasi, m^3 kg^-1 s^-2
  var HARI = 86400;           // detik per hari

  /** Intensitas relatif cakram bintang pada jarak r dari pusat (limb darkening kuadratik). */
  function intensitas(r, u1, u2) {
    if (r >= 1) return 0;
    var mu = Math.sqrt(1 - r * r);
    var s = 1 - mu;
    return 1 - u1 * s - u2 * s * s;
  }

  /** Fluks total cakram tanpa tertutup: 2π ∫ I(r) r dr = π (1 − u1/3 − u2/6). */
  function fluksTotal(u1, u2) {
    return Math.PI * (1 - u1 / 3 - u2 / 6);
  }

  /**
   * Sudut (radian) dari cincin berjari-jari r yang tertutup cakram planet
   * berjari-jari k yang pusatnya berjarak z dari pusat bintang.
   */
  function sudutTertutup(r, z, k) {
    if (r <= k - z) return 2 * Math.PI;           // cincin seluruhnya di dalam planet
    if (r >= z + k || r <= z - k) return 0;        // cincin tidak tersentuh
    var c = (r * r + z * z - k * k) / (2 * r * z);
    if (c > 1) c = 1; else if (c < -1) c = -1;
    return 2 * Math.acos(c);
  }

  /**
   * Fluks relatif F(z) = 1 − (cahaya tertutup)/(cahaya total).
   * Metode cincin: cakram bintang dibagi menjadi n cincin tipis hanya pada rentang
   * jari-jari yang mungkin tersentuh planet, [max(0, z−k), min(1, z+k)].
   * Peubah diganti r = r0 + (r1 − r0)(1 − cos θ)/2 agar titik hitung rapat di kedua
   * ujung, tempat fungsi berubah paling tajam.
   */
  function fluks(z, k, u1, u2, n) {
    n = n || 400;
    if (z >= 1 + k) return 1;
    var r0 = Math.max(0, z - k), r1 = Math.min(1, z + k);
    var tertutup = 0;
    // seluruh cakram dalam [0, r0] tertutup penuh jika planet menutupi pusat
    if (z < k) {
      // cincin r < k − z tertutup penuh; tangani lewat sudutTertutup = 2π
      r0 = 0;
    }
    var dth = Math.PI / n;
    for (var j = 0; j < n; j++) {
      var th = (j + 0.5) * dth;
      var r = r0 + (r1 - r0) * (1 - Math.cos(th)) / 2;
      var drdth = (r1 - r0) * Math.sin(th) / 2;
      tertutup += intensitas(r, u1, u2) * sudutTertutup(r, z, k) * r * drdth * dth;
    }
    return 1 - tertutup / fluksTotal(u1, u2);
  }

  /** Jarak proyeksi pusat planet–bintang z pada fase φ (radian, 0 = tengah transit), orbit lingkaran. */
  function jarakProyeksi(fase, aR, b) {
    var cosi = b / aR;
    var x = aR * Math.sin(fase);
    var y = b * Math.cos(fase);
    return { z: Math.sqrt(x * x + y * y), x: x, y: y, depan: Math.cos(fase) > 0 };
  }

  /** Inklinasi orbit (derajat) dari b dan a/R⋆. */
  function inklinasi(aR, b) {
    var c = b / aR;
    if (c > 1) c = 1;
    return Math.acos(c) * 180 / Math.PI;
  }

  /** Durasi transit (hari): T14 total (kontak I–IV) dan T23 dasar datar (kontak II–III). Winn (2010). */
  function durasi(P, aR, k, b) {
    var i = Math.acos(Math.min(1, b / aR));
    var si = Math.sin(i);
    function T(kk) {
      var arg = (kk * kk - b * b);
      if (arg <= 0) return 0;
      var s = Math.sqrt(arg) / (aR * si);
      if (s > 1) s = 1;
      return P / Math.PI * Math.asin(s);
    }
    return { T14: T(1 + k), T23: T(1 - k) };
  }

  /** Status geometri: 'penuh', 'grazing', atau 'tidak'. */
  function statusTransit(k, b) {
    if (b >= 1 + k) return "tidak";
    if (b > 1 - k) return "grazing";
    return "penuh";
  }

  /** Densitas bintang (g/cm^3) dari P (hari) dan a/R⋆ — Seager & Mallén-Ornelas (2003). */
  function densitasBintang(P, aR) {
    var Ps = P * HARI;
    var rho = 3 * Math.PI * Math.pow(aR, 3) / (G * Ps * Ps); // kg/m^3
    return rho / 1000;
  }

  /** a/R⋆ dari densitas bintang (g/cm^3) dan P (hari) — kebalikan rumus di atas. */
  function aRdariDensitas(rhoGcm3, P) {
    var Ps = P * HARI;
    return Math.cbrt(G * rhoGcm3 * 1000 * Ps * Ps / (3 * Math.PI));
  }

  /** Peluang transit geometris ≈ (1 + k)/(a/R⋆). */
  function peluangTransit(aR, k) {
    return Math.min(1, (1 + (k || 0)) / aR);
  }

  /** Kurva cahaya di sekitar transit: waktu (jam dari tengah transit) dan fluks. */
  function kurvaCahaya(p, jumlahTitik, rentangJam) {
    jumlahTitik = jumlahTitik || 300;
    var d = durasi(p.P, p.aR, p.k, p.b);
    var setengah = rentangJam || Math.max(1.5, d.T14 * 24 * 0.85);
    var t = [], f = [];
    for (var j = 0; j < jumlahTitik; j++) {
      var jam = -setengah + 2 * setengah * j / (jumlahTitik - 1);
      var fase = 2 * Math.PI * (jam / 24) / p.P;
      var pos = jarakProyeksi(fase, p.aR, p.b);
      t.push(jam);
      f.push(pos.depan ? fluks(pos.z, p.k, p.u1, p.u2, p.n || 300) : 1);
    }
    return { t: t, f: f, setengahJam: setengah };
  }


  // ======================= Tambahan versi 2 =======================
  var R_SUN = 6.957e8, AU = 1.495978707e11, R_BUMI_PER_R_SUN = 109.2, T_SUN = 5772;

  /** Warna bintang (RGB 0–255) dari suhu efektif, pendekatan spektrum benda hitam (algoritme Helland). */
  function warnaBintang(T) {
    var t = Math.max(1000, Math.min(40000, T)) / 100, r, g, b;
    if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; }
    else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); }
    if (t >= 66) b = 255; else if (t <= 19) b = 0; else b = 138.5177312231 * Math.log(t - 10) - 305.0447927307;
    function c(x) { return Math.max(0, Math.min(255, x)); }
    return [c(r), c(g), c(b)];
  }

  /** Warna tampilan bintang (ilustratif, kroma diperkuat agar perbedaan suhu terlihat jelas di layar). */
  function warnaTampilan(T) {
    var tabel = [[2600, 255, 110, 50], [3500, 255, 150, 70], [4500, 255, 185, 95], [5200, 255, 210, 120], [5800, 255, 226, 150],
                 [6500, 255, 240, 205], [7500, 236, 240, 255], [9000, 205, 222, 255], [12000, 170, 195, 255]];
    if (T <= tabel[0][0]) return tabel[0].slice(1);
    for (var i = 1; i < tabel.length; i++) if (T <= tabel[i][0]) {
      var a = tabel[i - 1], b = tabel[i], s = (T - a[0]) / (b[0] - a[0]);
      return [a[1] + s * (b[1] - a[1]), a[2] + s * (b[2] - a[2]), a[3] + s * (b[3] - a[3])];
    }
    return tabel[tabel.length - 1].slice(1);
  }

  /** Koefisien limb darkening kuadratik (pita Kepler) dari Teff dan log g.
   *  Regresi polinomial pada kolom koi_ldm_coeff1/2 katalog KOI (n = 9.180; rms 0,05 dan 0,04). */
  function ldDariTeff(T, logg) {
    var x = (T - 5500) / 1000, g = (logg == null ? 4.4 : logg) - 4.4;
    var u1 = 0.44778 - 0.14839 * x - 0.02954 * x * x + 0.01656 * x * x * x - 0.02712 * g + 0.02604 * g * x;
    var u2 = 0.23178 + 0.08114 * x + 0.01917 * x * x - 0.01165 * x * x * x + 0.01921 * g - 0.02234 * g * x;
    return { u1: Math.max(0, Math.min(1, u1)), u2: Math.max(-0.3, Math.min(0.7, u2)) };
  }

  /** Besaran fisis turunan (Bab 2, Pers. 2.10–2.12). Rs dalam R☉, Teff dalam K, albedo Bond AB. */
  function besaranFisis(p, AB) {
    AB = AB == null ? 0.3 : AB;
    var aAU = p.aR * p.Rs * R_SUN / AU;
    return {
      RpBumi: R_BUMI_PER_R_SUN * p.k * p.Rs,
      Teq: p.Teff * Math.pow(1 - AB, 0.25) * Math.sqrt(1 / (2 * p.aR)),
      S: p.Rs * p.Rs * Math.pow(p.Teff / T_SUN, 4) / (aAU * aAU),
      aAU: aAU
    };
  }

  /** Rasio sinyal terhadap derau ala Kepler: SNR = (δ/CDPP₆,₅ʲ) √(T₁₄/6,5 jam) √N_transit. */
  function snrDeteksi(p, cdppPpm, hariAmat, siklusKerja) {
    hariAmat = hariAmat || 1460; siklusKerja = siklusKerja || 0.9;
    var st = statusTransit(p.k, p.b);
    if (st === "tidak") return { snr: 0, nTransit: 0, dalam: 0 };
    var dalam = 1 - fluks(p.b, p.k, p.u1, p.u2, 300);
    var T14jam = durasi(p.P, p.aR, p.k, p.b).T14 * 24;
    var nTr = Math.max(0, Math.floor(hariAmat * siklusKerja / p.P));
    if (p.P < hariAmat && nTr === 0) nTr = 1;
    var snr = dalam / (cdppPpm * 1e-6) * Math.sqrt(Math.max(T14jam, 1e-6) / 6.5) * Math.sqrt(nTr);
    return { snr: snr, nTransit: nTr, dalam: dalam, T14jam: T14jam };
  }

  /** Inversi analitik Seager & Mallén-Ornelas (2003), orbit lingkaran tanpa limb darkening.
   *  dF: kedalaman (pecahan), tT = T14, tF = T23 (jam), P (hari). */
  function inversiSMO(dF, tT, tF, P) {
    var s = Math.sqrt(dF), Pj = P * 24;
    var sT = Math.sin(Math.PI * tT / Pj), sF = Math.sin(Math.PI * tF / Pj);
    var q = (sF * sF) / (sT * sT);
    var b2 = ((1 - s) * (1 - s) - q * (1 + s) * (1 + s)) / (1 - q);
    var b = Math.sqrt(Math.max(0, b2));
    var aR = Math.sqrt(((1 + s) * (1 + s) - b * b * (1 - sT * sT)) / (sT * sT));
    return { k: s, b: b, aR: aR, rho: densitasBintang(P, aR), i: inklinasi(aR, b), sah: b2 >= 0 && isFinite(aR) };
  }

  /** Pembangkit bilangan acak berbiji (mulberry32) dan normal baku (Box–Muller). */
  function acak(biji) {
    var a = biji >>> 0;
    function u() { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    return { u: u, n: function () { var x = u() || 1e-12, y = u(); return Math.sqrt(-2 * Math.log(x)) * Math.cos(2 * Math.PI * y); } };
  }

  /** Fluks model pada waktu (jam dari tengah transit). */
  function fluksPadaJam(jam, p, n) {
    var pos = jarakProyeksi(2 * Math.PI * (jam / 24) / p.P, p.aR, p.b);
    return pos.depan ? fluks(pos.z, p.k, p.u1, p.u2, n || 120) : 1;
  }

  /** χ² data terhadap model. data = {t:[jam], f:[], s:[] } */
  function chi2(data, p, n) {
    var c = 0;
    for (var i = 0; i < data.t.length; i++) { var r = (data.f[i] - fluksPadaJam(data.t[i], p, n)) / data.s[i]; c += r * r; }
    return c;
  }

  /** Simpleks Nelder–Mead. f: fungsi R^n → R; x0: titik awal; langkah: ukuran simpleks awal.
   *  Mengembalikan {x, fx, riwayat:[x...]}. */
  function nelderMead(f, x0, langkah, iterMaks, tol) {
    var n = x0.length, S = [x0.slice()], i, j;
    for (i = 0; i < n; i++) { var x = x0.slice(); x[i] += langkah[i]; S.push(x); }
    var F = S.map(f), riwayat = [];
    iterMaks = iterMaks || 300; tol = tol || 1e-8;
    for (var it = 0; it < iterMaks; it++) {
      var urut = F.map(function (v, k) { return k; }).sort(function (a, b) { return F[a] - F[b]; });
      S = urut.map(function (k) { return S[k]; }); F = urut.map(function (k) { return F[k]; });
      riwayat.push(S[0].slice());
      if (Math.abs(F[n] - F[0]) < tol * (Math.abs(F[0]) + 1e-12)) break;
      var c = new Array(n).fill(0);
      for (i = 0; i < n; i++) for (j = 0; j < n; j++) c[j] += S[i][j] / n;
      var xr = c.map(function (v, k) { return v + (v - S[n][k]); }), fr = f(xr);
      if (fr < F[0]) {
        var xe = c.map(function (v, k) { return v + 2 * (v - S[n][k]); }), fe = f(xe);
        if (fe < fr) { S[n] = xe; F[n] = fe; } else { S[n] = xr; F[n] = fr; }
      } else if (fr < F[n - 1]) { S[n] = xr; F[n] = fr; }
      else {
        var xc = c.map(function (v, k) { return v + 0.5 * (S[n][k] - v); }), fc = f(xc);
        if (fc < F[n]) { S[n] = xc; F[n] = fc; }
        else for (i = 1; i <= n; i++) { S[i] = S[i].map(function (v, k) { return S[0][k] + 0.5 * (v - S[0][k]); }); F[i] = f(S[i]); }
      }
    }
    return { x: S[0], fx: F[0], riwayat: riwayat };
  }

  var api = {
    G: G, intensitas: intensitas, fluksTotal: fluksTotal, sudutTertutup: sudutTertutup,
    fluks: fluks, jarakProyeksi: jarakProyeksi, inklinasi: inklinasi, durasi: durasi,
    statusTransit: statusTransit, densitasBintang: densitasBintang,
    aRdariDensitas: aRdariDensitas, peluangTransit: peluangTransit, kurvaCahaya: kurvaCahaya,
    warnaBintang: warnaBintang, warnaTampilan: warnaTampilan, ldDariTeff: ldDariTeff, besaranFisis: besaranFisis, snrDeteksi: snrDeteksi,
    inversiSMO: inversiSMO, acak: acak, fluksPadaJam: fluksPadaJam, chi2: chi2, nelderMead: nelderMead
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.Fisika = api;
})(this);
