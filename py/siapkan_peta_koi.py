# siapkan_peta_koi.py — membuat js/data_koi.js untuk tab "Peta KOI & ML".
# Sumber: unduhan TAP NASA Exoplanet Archive 2 Des 2026 dan keluaran Bab 4 tesis (RM3).
# SHAP XGBoost dan RF (TreeSHAP, model kanonik tanpa kalibrasi) dan kontribusi LR c_j = beta_j z_j;
# intersep LR dari data/intersep_LR.json (dibuat py/hitung_intersep_LR.py).
# Pakai: python siapkan_peta_koi.py <TAP.csv> <folder keluaran_bab4> <keluaran.js>
import sys, json, os
import numpy as np, pandas as pd

def r(x, sig=4):
    return [None if not np.isfinite(v) else float(f"{v:.{sig}g}") for v in np.asarray(x, float)]

def main(tap, kel, out):
    d = pd.read_csv(tap, comment="#")
    kode = {"CONFIRMED": "C", "FALSE POSITIVE": "F", "CANDIDATE": "K"}
    d = d[d.koi_disposition.isin(kode)].reset_index(drop=True)
    s = pd.read_csv(f"{kel}/RM3_skor_kandidat_kanonik.csv")
    l = pd.read_csv(f"{kel}/RM3_kandidat_lengkap.csv")
    z = np.load(f"{kel}/shap_kandidat_XGB.npz")
    zr = np.load(f"{kel}/shap_kandidat_RF.npz")
    C = np.load(f"{kel}/kontribusi_LR_kandidat.npy")
    b0 = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "intersep_LR.json"), encoding="utf-8"))["intersep"]
    assert list(zr["fitur"]) == list(z["fitur"]) and C.shape == z["phi"].shape == zr["phi"].shape
    assert (s.kepoi_name.values == l.kepoi_name.values).all()
    idx = {n: i for i, n in enumerate(s.kepoi_name)}
    kandidat = [idx.get(n, -1) for n in d.kepoi_name]
    data = {
        "meta": {"sumber": "NASA Exoplanet Archive, tabel KOI cumulative (TAP, 2 Des 2026); skor dan SHAP dari Bab 4 tesis (model kanonik K10, pembobotan kelas W1)",
                 "fitur": [str(f) for f in z["fitur"]], "ev": float(z["ev"]), "evRF": float(zr["ev"]), "evLR": float(b0)},
        "nama": d.kepoi_name.tolist(),
        "kepler": [n if isinstance(n, str) else "" for n in d.kepler_name],
        "disp": "".join(kode[x] for x in d.koi_disposition),
        "P": r(d.koi_period, 6), "Rp": r(d.koi_prad), "k": r(d.koi_ror), "b": r(d.koi_impact),
        "aR": r(d.koi_dor), "u1": r(d.koi_ldm_coeff1, 3), "u2": r(d.koi_ldm_coeff2, 3),
        "Teff": r(d.koi_steff), "snr": r(d.koi_model_snr, 3), "dalam": r(d.koi_depth),
        "dur": r(d.koi_duration), "Teq": r(d.koi_teq),
        "ik": kandidat,
        "kand": {
            "kelompok": l.kelompok.tolist(),
            "skor": {m: r(s[m + "|W1"], 3) for m in ["RF", "XGB", "LR", "SVM"]},
            "phi": [r(row, 3) for row in z["phi"]],
            "phiRF": [r(row, 3) for row in zr["phi"]],
            "phiLR": [r(row, 3) for row in C],
            "X": [r(row, 4) for row in l[[str(f) for f in z["fitur"]]].to_numpy(float)],
        },
    }
    teks = "/* DIBUAT OTOMATIS oleh py/siapkan_peta_koi.py */\nwindow.DATA_KOI = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
    open(out, "w", encoding="utf-8").write(teks)
    print(out, len(teks) // 1024, "KB;", len(d), "KOI;", (np.array(kandidat) >= 0).sum(), "kandidat bertaut")

if __name__ == "__main__":
    main(*sys.argv[1:4])
