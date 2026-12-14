# siapkan_galeri.py — membuat data/koi_contoh.json untuk Galeri Kepler.
# Sumber: unduhan NASA Exoplanet Archive (TAP) 2 Des 2026 dan keluaran Bab 4 tesis.
# Jalankan sekali:  python siapkan_galeri.py <KOI_cumulative_TAP.csv> <RM3_studi_kasus.csv> <keluaran.json>
import sys, json
import pandas as pd

PILIHAN = {
    "K00072.01": "Planet berbatu pertama yang dikonfirmasi Kepler. Periodenya kurang dari 1 hari, jadi orbitnya sangat dekat dan transitnya singkat.",
    "K00087.01": "Planet di zona laik huni bintang mirip Matahari. Periodenya hampir 290 hari, jadi a/R⋆ besar dan transitnya lama (lebih dari 7 jam).",
    "K00002.01": "Jupiter panas (dikenal juga sebagai HAT-P-7 b). Transitnya dalam, sekitar 0,6%, dan bentuk U akibat limb darkening jelas terlihat.",
    "K00017.01": "Jupiter panas lain dengan b hampir nol, sehingga planet melintas tepat di tengah cakram bintang.",
    "K00754.01": "False positive. Nilai b lebih besar dari 1 tetapi kurang dari 1 + k, jadi geometrinya grazing dan kurvanya berbentuk V. Radius 33 R⊕ terlalu besar untuk planet; kemungkinan besar bintang ganda gerhana.",
    "K00998.01": "False positive. Radius 36 R⊕ dan kedalaman hampir 9%. Coba hitung densitas bintang dari P dan a/R⋆, lalu bandingkan dengan bintang mirip Matahari (sekitar 1,4 g/cm³).",
    "K00548.02": "Kandidat grey zone dari Bab 4: model pohon (RF, XGBoost) memberi skor rendah, sedangkan LR dan SVM memberi skor tinggi. Planet seukuran Bumi dengan sinyal lemah.",
    "K02700.01": "Kandidat grey zone dari Bab 4 dengan pola terbalik: RF dan XGBoost memberi skor tinggi, LR dan SVM rendah.",
}

def main(path_tap, path_studi, path_out):
    d = pd.read_csv(path_tap, comment="#")
    s = pd.read_csv(path_studi).set_index("kepoi_name")
    hasil = []
    for nama, ket in PILIHAN.items():
        r = d.loc[d.kepoi_name == nama].iloc[0]
        e = {
            "koi": nama,
            "nama": r.kepler_name if isinstance(r.kepler_name, str) else None,
            "disposisi": r.koi_disposition,
            "P": round(float(r.koi_period), 6), "k": round(float(r.koi_ror), 5),
            "b": round(float(r.koi_impact), 4), "aR": round(float(r.koi_dor), 3),
            "u1": round(float(r.koi_ldm_coeff1), 4), "u2": round(float(r.koi_ldm_coeff2), 4),
            "kedalaman_ppm": float(r.koi_depth), "durasi_jam": float(r.koi_duration),
            "Rp_bumi": float(r.koi_prad), "R_bintang": float(r.koi_srad),
            "Teff": float(r.koi_steff), "Teq": float(r.koi_teq),
            "keterangan": ket,
        }
        if nama in s.index:
            q = s.loc[nama]
            e["skor"] = {m: round(float(q["s_" + m]), 3) for m in ["RF", "XGB", "LR", "SVM"]}
            e["f_grey"] = float(q.f_grey)
        hasil.append(e)
    meta = {"sumber": "NASA Exoplanet Archive, tabel KOI cumulative (unduhan TAP 2 Des 2026); skor model dari Bab 4 tesis",
            "lisensi": "Data NASA berstatus domain publik"}
    json.dump({"meta": meta, "koi": hasil}, open(path_out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

if __name__ == "__main__":
    main(*sys.argv[1:4])
