# Virtual Lab: Eksoplanet — versi 2.18.1 (16 Des 2026)

**Pembuat:** Muhamad Ruslanudin (ORCID https://orcid.org/0009-0006-1156-8306), Program Studi Magister Fisika, FMIPA Universitas Padjadjaran. © 2026, kode berlisensi MIT (lihat `LICENSE`).

**Cara mengutip:** Ruslanudin, M. (2026). *Virtual Lab: Eksoplanet* [Perangkat lunak]. Universitas Padjadjaran; Zenodo. https://doi.org/10.5281/zenodo.25200669 (Concept DOI, mewakili semua versi; DOI versi 2.15: https://doi.org/10.5281/zenodo.25200670)

**Pengungkapan penggunaan AI:** Kode aplikasi dikembangkan dengan bantuan asisten AI (Claude, Anthropic); seluruh isi telah diperiksa dan menjadi tanggung jawab penulis.


Perubahan 2.18.1 (ORCID):
- ORCID iD penulis (https://orcid.org/0009-0006-1156-8306) ditambahkan di CITATION.cff (agar release berikutnya di Zenodo tertaut ke profil ORCID), README, BACA_DULU, dan nama di kaki halaman.

Perubahan 2.18 (Concept DOI dan kutipan di ekspor):
- Cara mengutip di kaki halaman, README, BACA_DULU, dan CITATION.cff kini memakai Concept DOI https://doi.org/10.5281/zenodo.25200669 yang mewakili semua versi dan selalu mengarah ke versi terbaru, sehingga tidak perlu diganti saat ada release baru.
- Ekspor PNG memuat baris kutipan dan DOI di bagian bawah gambar; ekspor CSV memuat baris keterangan versi aplikasi, waktu ekspor, cara mengutip, dan DOI (berawalan #, sehingga data tetap terbaca Excel, pandas, dan numpy).

Perubahan 2.17.1 (perbaikan galat):
- Galat tombol Bandingkan (dilaporkan pengguna): setelah parameter diubah, sumbu grafik menyesuaikan diri dengan kurva model yang baru, sehingga kurva oranye tampak tetap dan kurva pembanding yang tampak berubah. Kini, selama ada pembanding, sumbu waktu dan sumbu fluks memakai rentang gabungan kedua kurva, sehingga kurva pembanding diam dan kurva model yang bergerak.

Perubahan 2.17 (ajakan memasang di HP):
- Saat pertama dibuka di HP muncul lembar ajakan "Pasang Eksoplanet di HP Anda" (`js/pasang.js`): Android/Chrome memakai dialog pasang bawaan peramban (tombol "Pasang sekarang"); iPhone/iPad Safari menampilkan 2 langkah "Bagikan → Tambah ke Layar Utama"; peramban HP lain menampilkan langkah lewat menu. Tidak muncul di laptop, bila sudah terpasang, atau 7 hari setelah ditutup. Bisa ditutup dengan "Nanti saja", Esc, atau mengetuk latar; axe bersih di tema gelap dan terang. Uji tampilan: tambahkan `?uji-pasang=android`, `ios`, atau `manual` di alamat.
- manifest.json dilengkapi deskripsi, kategori, dan 2 tangkapan layar (HP dan laptop) sehingga dialog pasang Chrome Android tampil lebih kaya.

Perubahan 2.16 (pratinjau tautan):
- Saat alamat situs dibagikan di WhatsApp, Telegram, Facebook, LinkedIn, atau X, kini muncul kartu pratinjau berisi judul, deskripsi, dan gambar 1200×630 (`og.jpg`, 81 KB; meta Open Graph dan Twitter Card di index.html). Gambar dibuat dari `alat/kartu_bagikan.html` (kurva cahaya dihitung dengan `js/fisika.js`) lalu dipotret dengan Playwright.

Perubahan 2.15.2 (perbaikan):
- Suntingan kaki halaman oleh penulis langsung di GitHub (lisensi p5.js dan KaTeX tidak lagi ditulis di kaki halaman; tetap tercantum di BACA_DULU dan folder vendor/) tidak tampil karena VERSI di sw.js belum dinaikkan, sehingga peramban terus memakai salinan lama. VERSI dinaikkan; titik pemisah sisa di akhir baris dihapus. Catatan: setiap mengubah berkas, naikkan juga VERSI di sw.js.

Perubahan 2.15.1 (DOI):
- DOI Zenodo rilis v2.15: https://doi.org/10.5281/zenodo.25200670. Dipasang di cara mengutip (kaki halaman, README, BACA_DULU), lencana DOI di README, dan kolom doi di CITATION.cff. Aplikasi tidak berubah; kutipan tetap merujuk Versi 2.15 yang diarsipkan Zenodo.

Perubahan 2.15 (pengungkapan AI):
- Kalimat pengungkapan penggunaan asisten AI ditambahkan di BACA_DULU dan README (permintaan pengguna). Repo GitHub dibuat ulang dengan riwayat komit atas nama penulis.

Perubahan 2.14 (rilis publik di GitHub Pages):
- Alamat aplikasi: https://ruslanudin.github.io/vlab-eksoplanet/ (repo https://github.com/ruslanudin/vlab-eksoplanet).
- Tombol "Buka di Google Colab" di Simulator membuka notebook langsung dari repo.
- Notebook bagian 7 mengunduh kedua CSV otomatis dari situs aplikasi (cadangan: berkas mentah repo); unggah manual hanya bila tidak ada internet.
- CITATION.cff ditambahkan sehingga GitHub menampilkan tombol "Cite this repository" dan Zenodo dapat membaca metadatanya saat membuat DOI.
- Cara mengutip dan kaki halaman memuat alamat situs dan tautan kode di GitHub.

Perubahan 2.13 (nama aplikasi):
- Nama aplikasi diganti dari "Lab Angkasa: Eksoplanet" menjadi "Virtual Lab: Eksoplanet" (keputusan pengguna, 14 Des 2026) di judul halaman, kepala halaman, kaki halaman, cara mengutip, manifest PWA (nama pendek di layar HP: "Eksoplanet"), berkas ekspor, dan notebook Colab. Kalimat pembuka diubah menjadi "Simulasi dan analisis kurva cahaya transit" agar tidak mengulang kata "virtual lab". Nama internal (kunci penyimpanan tema dan cache) tidak diubah agar pengaturan pengguna lama tetap terbaca.

Perubahan 2.12 (kaki halaman):
- Kaki halaman diringkas menjadi tiga baris berisi yang wajib saja: pembuat dan afiliasi; nama, versi, hak cipta, lisensi, sumber data, dan lisensi pustaka pihak ketiga; cara mengutip. Daftar pintasan keyboard dipindah dari kaki halaman (tetap tertulis di keterangan tombol dan di berkas ini: Spasi = jeda/jalan animasi, 1–6 = pindah tab, T = mode proyektor, K = mode kelas).

Perubahan 2.11 (warna dan tipografi):
- Peta KOI memakai palet Okabe–Ito yang aman bagi buta warna (Wong, 2011, *Nature Methods* 8, 441) dan bentuk penanda berbeda per kelompok kandidat: A+ segitiga ke atas, A− segitiga ke bawah, grey zone belah ketupat bertepi, 3 lawan 1 persegi; CONFIRMED dan FALSE POSITIVE titik bulat. Selisih warna terkecil antarkelas (ΔE CIELAB, simulasi deuteranopia dan protanopia Machado dkk., 2009) naik dari 8,2 menjadi 16,3 (tema gelap) dan 16,0 (tema terang). Tema terang punya varian warna sendiri dan tepi gelap pada penanda kandidat agar kontras grafis ≥ 3:1. Batang skor dan SHAP ikut palet yang sama; lencana kelas memakai ikon bentuk dan teks netral. Rujukan Wong (2011) ditambahkan (36 total).
- Ukuran huruf: teks terkecil naik dari 11,5 px ke 13 px (keterangan penggeser, KPI, lencana Tantangan, legenda dan diagram SHAP di Peta, label isian); catatan naik ke 13,4 px; label kanvas dari 11 px ke 12,5 px. Teks di bawah 12,5 px tinggal subskrip (Simulator 37% → 1%, Peta 17% → 2%, Tantangan 10% → 0%).
- Mode kelas kini memperbesar seluruh antarmuka (sebelumnya ukuran berbasis rem tidak ikut membesar) dan label kanvas menjadi 14,5 px; jarak label sumbu y diatur otomatis agar tidak bertumpuk.
- Angka tampilan memakai koma desimal (waktu dan fluks di bawah animasi, label sumbu waktu). Titik desimal tetap dipakai di CSV dan kode Python.
- Notebook Colab: warna dan bentuk penanda peta KOI sama dengan web app; kontur batas deteksi memakai palet Okabe–Ito + gaya garis berbeda dan label sumbu berkoma desimal.
- Panjang baris paragraf Teori sengaja tidak diubah (keputusan pengguna).

Perubahan 2.10 (batasan model, notebook Colab versi 2, uji menyeluruh):
- Teori bagian 9 "Batasan model": 13 asumsi dalam 4 kelompok (model fisika transit, data sintetis dan deteksi, pencocokan model, skor model dan SHAP), masing-masing dengan akibatnya dan cara riset menanganinya; persamaan efek fotoeksentrik dengan keterangan simbol; 11 rujukan baru (35 total), semuanya diperiksa lewat Crossref dan abstrak atau teks penuh.
- Notebook Colab disinkronkan dengan fitur v2 (36 sel): besaran fisis, penggeser dengan limb darkening otomatis, data berderau ala Kepler dan SNR, batas deteksi, Lab Analisis (misteri yang sama dengan web app, Nelder–Mead scipy, inversi SMO, peta Δχ²), peta KOI 4 model dan grey zone (angka Bab 4 terulang persis: 612; 541; rasio laju 2,48 dan 2,20), SHAP XGBoost/RF/LR, 5 latihan soal, ringkasan batasan model.
- `py/transit.py` ditambah fungsi v2 (status_transit, ld_dari_teff, besaran_fisis, snr_deteksi, inversi_smo, Acak, buat_observasi, chi2, dll.). Hasilnya sama dengan `js/fisika.js` (selisih ≤ 5×10⁻¹² pada 25 kasus acak, termasuk data berderau berbiji yang sama).
- Data notebook: `data/koi_peta.csv` dan `data/koi_kandidat_ml.csv` (dibuat `py/siapkan_csv_notebook.py`, skor presisi penuh).
- Dapur Python: contoh baru "Data berderau dan SNR".
- Hasil uji menyeluruh: tombol Petunjuk/Penjelasan diberi aria-expanded; baris statistik judul di HP tidak lagi digulir menyamping (axe: scrollable-region-focusable); dua persamaan (limb darkening dan b² SMO) dipecah dua baris agar muat di HP 390 px; persamaan yang masih meluap di layar sangat kecil bisa difokus dan digeser dengan keyboard; fon KaTeX ikut disimpan untuk mode offline.

Perubahan 2.9.1 (perbaikan galat):
- Galat di 2.9: menekan tombol Proyektor/Tema gelap, Mode kelas, atau Bagikan (juga pintasan T dan K) menyembunyikan semua isi tab sehingga halaman tampak kosong (hanya navigasi dan kaki halaman). Penyebab: tombol-tombol itu ikut terbaca sebagai tombol tab sejak dipindah ke bilah navigasi. Kini hanya tombol bertanda tab yang membuka halaman, dan nama tab yang tidak dikenal diabaikan.
- Tema terang: latar di bawah kaki halaman ikut terang (sebelumnya tersisa jalur gelap).
- Tombol Mode kelas berganti tulisan menjadi "✕ Keluar mode kelas" saat aktif.

Perubahan 2.9 (UI/UX untuk presentasi):
- Simulator: animasi dan kurva cahaya muat dalam satu layar laptop (diuji 1366×650 sampai 1920×1000); kontrol mode tampil di atas kanvas.
- Mode proyektor (tema terang) untuk proyektor kelas; tombol ☀ Proyektor, ⛶ Mode kelas, dan Bagikan pindah ke bilah navigasi sehingga selalu terlihat (sebelumnya tombol Mode kelas ikut tersembunyi saat mode kelas aktif).
- Ekspor kurva cahaya: ⤓ PNG (dengan baris parameter) dan ⤓ CSV (model, pembanding, observasi, bin).
- Teori: daftar isi menempel di samping (layar lebar) atau baris tautan (HP); tombol "?" di tiap grup penggeser membuka bagian Teori terkait.
- Aksesibilitas: kontras teks redup dinaikkan ke ≥ 4,5:1 (WCAG AA), label untuk menu pilihan dan kanvas, aria-pressed pada tombol saklar; pemeriksaan axe-core bersih di keenam tab (tema gelap dan terang).
- Pintasan keyboard: Spasi = jeda/jalan, 1–6 = pindah tab, T = mode proyektor, K = mode kelas.

Perubahan 2.8: pengantar "Apa itu eksoplanet?" dilengkapi: istilah massa sejati, deuterium, katai cokelat, dan metalisitas; keterangan simbol rasio massa IAU; penjelasan titik Lagrange L4/L5, asal angka 2/(25 + √621) dari syarat kestabilan 27μ(1 − μ) < 1, dan makna fisis batas 1/25 (Lecavelier des Etangs & Lissauer, 2022; Murray & Dermott, 1999).

Perubahan 2.7: setiap bagian Teori (1–8) dibuka dengan pengertian konsep beserta rujukannya (transit, kurva cahaya, kedalaman, parameter tumbukan, titik kontak, ingress/egress, grazing, durasi T14/T23, limb darkening, hukum Kepler III, densitas, inversi analitik, peluang transit, suhu kesetimbangan, fluks insolasi, SNR, CDPP, grey zone); setiap persamaan diberi "Keterangan simbol" (KaTeX sebaris); Pers. 2.5 ditampilkan; sumber faktor 109,2 diperjelas (dipakai katalog KOI, R⊙ nominal IAU / radius rata-rata Bumi 6.371 km).

Perubahan 2.6: penjelasan grey zone dibagi dua tempat. Teori bagian 8 memuat definisi lengkap (predictive multiplicity, IMDA, Pers. 2.35, hasil Bab 4: 612/1.977 = 31,0%, pola LR+SVM vs RF+XGBoost 88,4%, rasio laju SNR < 10 = 2,48 dan R < 2 R⊕ = 2,20); Peta KOI memuat ringkasan singkat dengan tautan ke Teori. Rujukan ditambah Marx dkk. (2020) dan Mykuliak & Vovk (2027).

Perubahan 2.5: nama model memakai istilah resmi seperti di naskah tesis: Random Forest (RF), XGBoost (eXtreme Gradient Boosting), Logistic Regression (LR), Support Vector Machine (SVM); "support vector", kernel RBF (Radial Basis Function), dan "intercept" tidak diterjemahkan; "nilai dasar" SHAP diganti "nilai harapan φ₀" sesuai Pers. 2.33 tesis.

Perubahan 2.4: panel SHAP di Peta KOI kini bisa memilih model: XGBoost dan Random Forest (TreeSHAP, dari keluaran Bab 4), regresi logistik (kontribusi c_j = β_j z_j, Pers. 3.13, intersep dihitung ulang identik oleh `py/hitung_intersep_LR.py` ke `data/intersep_LR.json`), dan keterangan mengapa SVM tidak punya atribusi. Fitur yang arahnya berlawanan dengan XGBoost ditandai ⇄. `js/data_koi.js` dibuat ulang (1,49 MB); kolom lama identik.

Perubahan 2.3: kaki halaman mencantumkan nama pembuat, afiliasi, versi, hak cipta, lisensi, dan cara mengutip; ditambah berkas `LICENSE` (MIT).

Perubahan 2.2: setiap persamaan di tab Teori diberi baris "Sumber"; paragraf konsep diberi sitasi; daftar Rujukan menjadi 21 entri APA 7 lengkap dengan DOI; sitasi juga ditambahkan di Simulator (CDPP, 7,1σ), Lab Analisis (Δχ², inversi SMO), dan Peta KOI (RF, XGBoost, SHAP). Setiap kartu Tantangan kini punya tombol Penjelasan (bisa dibuka kapan saja) dan baris sumber.

Perubahan 2.1: pengantar "Apa itu eksoplanet?" (definisi kerja IAU 2018 dan sejarah singkat, dengan rujukan) di tab Teori; mode kelas menyembunyikan bagian pembuka, penggeser tetap di kanan.

Laboratorium virtual kurva cahaya transit, luaran pendukung Bab 1 (Manfaat). PRD terbaru ada di folder induk.

## Cara membuka
- **Paling cepat:** klik dua kali `index.html`. Semua fitur jalan kecuali instal PWA dan mode offline.
- **Di VS Code:** ekstensi *Live Server* → klik kanan `index.html` → *Open with Live Server*.
- **Online gratis:** unggah isi folder ini ke repositori GitHub, aktifkan GitHub Pages, buka di HP, pilih "Tambahkan ke layar utama".

## Isi aplikasi
| Tab | Isi |
|---|---|
| Simulator | Bintang 2D realistis (warna dari T_eff, limb darkening, korona) atau orbit 3D (WebGL); kurva cahaya model + data berderau ala Kepler (kadens 29,4 menit, CDPP), bin ±1σ, residu; 10 besaran turunan termasuk SNR dan ambang 7,1σ |
| Lab Analisis | Data transit misteri; cocokkan k, b, a/R⋆ dengan χ²; auto-fit Nelder–Mead; inversi analitik Seager–Mallén-Ornelas; peta Δχ² b–a/R⋆ dengan kontur 1σ/2σ/3σ |
| Peta KOI & ML | 9.564 KOI (periode vs radius); kandidat diberi warna (palet Okabe–Ito) dan bentuk penanda kelompok Bab 4 (A+, A−, grey, 3 lawan 1); detail: skor RF/XGBoost/LR/SVM dan diagram SHAP XGBoost |
| Tantangan | 6 kartu (kedalaman, grazing, limb darkening, Bumi kedua, densitas, batas deteksi) |
| Dapur Python | Pyodide 314.0.8 + NumPy dari jsDelivr; 5 contoh kode |
| Teori | Pengantar eksoplanet (IAU), bagian 1–8 dengan persamaan KaTeX bernomor sesuai Bab 2, bagian 9 Batasan model, 36 rujukan APA |

## Berkas
| Berkas | Fungsi |
|---|---|
| `js/fisika.js` | Semua rumus (transit, durasi, densitas, SNR, inversi SMO, Nelder–Mead, warna bintang, LD dari T_eff) |
| `js/sketsa.js` | Gambar p5.js: bintang 2D, orbit 3D, kurva cahaya + data observasi |
| `js/analisis.js`, `js/peta.js`, `js/dapur.js`, `js/app.js` | Tab Lab Analisis, Peta KOI, Dapur Python, dan kendali umum |
| `js/data_koi.js` | Data peta (dibuat `py/siapkan_peta_koi.py` dari CSV TAP + keluaran Bab 4), dimuat hanya saat tab Peta dibuka |
| `js/data_tertanam.js` | Sorotan KOI + `transit.py` (dibuat `alat/bangun_tertanam.py`) |
| `vendor/` | p5.js 1.11.13 (LGPL-2.1), KaTeX 0.16.22 (MIT), huruf Inter dan JetBrains Mono (SIL OFL) |
| `Toolkit_Transit_Colab.ipynb` | Notebook Google Colab (Bab 1), versi 2: bagian 0–10 sejajar dengan tab web app |
| `data/koi_peta.csv`, `data/koi_kandidat_ml.csv` | Data untuk notebook bagian 7 (unggah ke Colab bersama notebook); dibuat `py/siapkan_csv_notebook.py` |

## Uji (14 Des 2026)
- v2.11, uji menyeluruh diulang: 164 dari 164 lulus (termasuk axe bersih di 6 tab × 2 tema × desktop dan HP), lalu bagian Simulator, Lab Analisis, Peta, dan mode kelas diulang setelah perubahan label kanvas: 34 dari 34 lulus. Pemindaian angka tampilan: tidak ada titik desimal tersisa di teks dan kanvas (selain kode KOI, nomor persamaan, dan pemisah ribuan). Tidak ada luapan horizontal di 1366 px (biasa dan mode kelas) dan 390 px.
- v2.11, notebook: 36 sel jalan tanpa galat.
- v2.10, uji menyeluruh otomatis (Playwright + axe-core): 6 tab di 5 ukuran layar (1920, 1366, 1280, 768, 390 px) dan 2 tema, semua tombol, pintasan keyboard, ekspor PNG/CSV, tautan bagikan, Lab Analisis, Peta KOI (SHAP 4 model), Tantangan, Dapur Python (5 contoh), Teori (18 persamaan dan 70 simbol tanpa galat, setiap sitasi ada di daftar rujukan); aksesibilitas axe bersih di 6 tab, 2 tema, desktop dan HP.
- v2.10, notebook: semua sel jalan tanpa galat (17 detik, sel lightkurve tidak diuji karena butuh akses MAST).
- `node alat/uji_kesetaraan.js`: JS vs batman (Mandel–Agol) maks 2,36 ppm pada 20 kasus.
- Inversi SMO tanpa limb darkening mengembalikan k, b, a/R⋆ persis; Nelder–Mead diuji pada fungsi uji.
- Dapur Python: Python vs JavaScript 0,0000 ppm (diuji dengan NumPy 2.6.0rc1 karena CDN diblokir di lingkungan uji).
- Peramban: Chrome desktop 1366 px dan ponsel 390 px, tanpa galat konsol.
- v2.2: 15 persamaan KaTeX tanpa galat, ke-15 persamaan punya baris sumber, 6 tombol Penjelasan berfungsi (buka/tutup).
- Koefisien limb darkening dari T_eff: regresi pada koi_ldm_coeff1/2 katalog (rms 0,05 dan 0,04).
- Skor model = model kanonik K10, pembobotan W1, terkalibrasi; SHAP = XGBoost mentah (log-odds, sebelum kalibrasi).
