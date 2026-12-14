# transit.py — versi Python dari js/fisika.js (metode cincin yang sama persis).
# Dipakai di tab "Dapur Python" (Pyodide) dan di notebook Google Colab.
import numpy as np

G = 6.674e-11      # konstanta gravitasi (m^3 kg^-1 s^-2)
HARI = 86400.0     # detik per hari


def intensitas(r, u1, u2):
    """Kecerlangan relatif cakram bintang pada jarak r dari pusat (limb darkening kuadratik)."""
    r = np.asarray(r, dtype=float)
    mu = np.sqrt(np.clip(1 - r**2, 0, None))
    s = 1 - mu
    return np.where(r < 1, 1 - u1*s - u2*s**2, 0.0)


def sudut_tertutup(r, z, k):
    """Sudut cincin berjari-jari r yang tertutup planet berjari-jari k pada jarak z."""
    r = np.asarray(r, dtype=float)
    c = np.clip((r**2 + z**2 - k**2) / (2*r*z + 1e-300), -1, 1)
    sudut = 2*np.arccos(c)
    sudut = np.where((r >= z + k) | (r <= z - k), 0.0, sudut)
    return np.where(r <= k - z, 2*np.pi, sudut)


def fluks(z, k, u1=0.4, u2=0.25, n=300):
    """Fluks relatif F(z) dengan metode cincin (lihat penjelasan di js/fisika.js)."""
    if z >= 1 + k:
        return 1.0
    r0 = 0.0 if z < k else max(0.0, z - k)
    r1 = min(1.0, z + k)
    th = (np.arange(n) + 0.5) * np.pi / n
    r = r0 + (r1 - r0) * (1 - np.cos(th)) / 2
    drdth = (r1 - r0) * np.sin(th) / 2
    tertutup = np.sum(intensitas(r, u1, u2) * sudut_tertutup(r, z, k) * r * drdth) * np.pi / n
    return 1 - tertutup / (np.pi * (1 - u1/3 - u2/6))


def durasi(P, aR, k, b):
    """T14 (kontak I–IV) dan T23 (kontak II–III) dalam hari, orbit lingkaran (Winn 2010)."""
    i = np.arccos(min(1.0, b / aR))
    def T(kk):
        arg = kk**2 - b**2
        if arg <= 0:
            return 0.0
        return P/np.pi * np.arcsin(min(1.0, np.sqrt(arg) / (aR*np.sin(i))))
    return T(1 + k), T(1 - k)


def densitas_bintang(P, aR):
    """Densitas bintang (g/cm^3) dari periode P (hari) dan a/R* (Seager & Mallén-Ornelas 2003)."""
    Ps = P * HARI
    return 3*np.pi*aR**3 / (G*Ps**2) / 1000


def kurva_cahaya(k, b, aR, P, u1=0.4, u2=0.25, jumlah_titik=300, n=300):
    """Waktu (jam dari tengah transit) dan fluks relatif di sekitar transit."""
    T14, _ = durasi(P, aR, k, b)
    h = max(1.5, T14*24*0.85)
    t = np.linspace(-h, h, jumlah_titik)
    fase = 2*np.pi*(t/24)/P
    x, y = aR*np.sin(fase), b*np.cos(fase)
    z = np.sqrt(x**2 + y**2)
    f = np.array([fluks(zz, k, u1, u2, n) if np.cos(ff) > 0 else 1.0 for zz, ff in zip(z, fase)])
    return t, f


# ======================= Tambahan versi 2 (sama dengan js/fisika.js versi 2) =======================
import math

R_SUN = 6.957e8              # radius Matahari nominal IAU (m)
AU = 1.495978707e11          # satuan astronomi (m)
R_BUMI_PER_R_SUN = 109.2     # R_sun / R_bumi (radius rata-rata Bumi 6.371 km)
T_SUN = 5772.0               # suhu efektif Matahari nominal IAU (K)


def status_transit(k, b):
    """'penuh', 'grazing', atau 'tidak' (Winn 2010)."""
    if b >= 1 + k:
        return 'tidak'
    return 'grazing' if b > 1 - k else 'penuh'


def inklinasi(aR, b):
    """Inklinasi orbit (derajat) dari b dan a/R*."""
    return math.degrees(math.acos(min(1.0, b / aR)))


def aR_dari_densitas(rho, P):
    """a/R* dari densitas bintang rho (g/cm^3) dan periode P (hari); kebalikan densitas_bintang."""
    Ps = P * HARI
    return (G * rho * 1000 * Ps**2 / (3*math.pi)) ** (1/3)


def peluang_transit(aR, k=0.0):
    """Peluang transit geometris (1 + k)/(a/R*), orbit lingkaran."""
    return min(1.0, (1 + k) / aR)


def ld_dari_teff(Teff, logg=4.4):
    """Koefisien limb darkening kuadratik pita Kepler dari Teff dan log g.
    Regresi polinomial pada kolom koi_ldm_coeff1/2 katalog KOI (n = 9.180; rms 0,05 dan 0,04)."""
    x, g = (Teff - 5500) / 1000, logg - 4.4
    u1 = 0.44778 - 0.14839*x - 0.02954*x*x + 0.01656*x**3 - 0.02712*g + 0.02604*g*x
    u2 = 0.23178 + 0.08114*x + 0.01917*x*x - 0.01165*x**3 + 0.01921*g - 0.02234*g*x
    return min(1.0, max(0.0, u1)), min(0.7, max(-0.3, u2))


def besaran_fisis(k, aR, Rs=1.0, Teff=5772.0, AB=0.3):
    """Radius planet (R_bumi), suhu kesetimbangan (K), fluks insolasi (S/S_bumi), dan a (AU).
    Bab 2 tesis Pers. 2.10-2.12; Rs dalam R_sun, albedo Bond AB = 0,3 seperti kolom koi_teq."""
    a_AU = aR * Rs * R_SUN / AU
    return dict(Rp_bumi=R_BUMI_PER_R_SUN * k * Rs,
                Teq=Teff * (1 - AB)**0.25 * math.sqrt(1 / (2*aR)),
                S=Rs**2 * (Teff / T_SUN)**4 / a_AU**2,
                a_AU=a_AU)


def snr_deteksi(k, b, aR, P, u1, u2, cdpp, hari_amat=1460, siklus_kerja=0.9):
    """SNR ala Kepler = (kedalaman/CDPP_6,5j) * sqrt(T14/6,5 jam) * sqrt(N_transit); ambang deteksi 7,1."""
    if status_transit(k, b) == 'tidak':
        return dict(snr=0.0, n_transit=0, dalam=0.0, T14_jam=0.0)
    dalam = float(1 - fluks(b, k, u1, u2, 300))
    T14_jam = durasi(P, aR, k, b)[0] * 24
    n_tr = max(0, math.floor(hari_amat * siklus_kerja / P))
    if P < hari_amat and n_tr == 0:
        n_tr = 1
    snr = dalam / (cdpp*1e-6) * math.sqrt(max(T14_jam, 1e-6) / 6.5) * math.sqrt(n_tr)
    return dict(snr=snr, n_transit=n_tr, dalam=dalam, T14_jam=T14_jam)


def inversi_smo(dF, tT, tF, P):
    """Inversi analitik Seager & Mallen-Ornelas (2003): orbit lingkaran, tanpa limb darkening.
    dF kedalaman (pecahan), tT = T14 dan tF = T23 (jam), P (hari)."""
    s, Pj = math.sqrt(dF), P * 24
    sT, sF = math.sin(math.pi*tT/Pj), math.sin(math.pi*tF/Pj)
    q = sF**2 / sT**2
    b2 = ((1 - s)**2 - q*(1 + s)**2) / (1 - q)
    b = math.sqrt(max(0.0, b2))
    aR = math.sqrt(((1 + s)**2 - b*b*(1 - sT*sT)) / (sT*sT))
    return dict(k=s, b=b, aR=aR, rho=densitas_bintang(P, aR), i=inklinasi(aR, b), sah=b2 >= 0)


class Acak:
    """Bilangan acak berbiji, sama persis dengan F.acak di web app (mulberry32 + Box-Muller)."""
    def __init__(self, biji):
        self.a = biji & 0xFFFFFFFF

    def u(self):
        M = 0xFFFFFFFF
        a = self.a = (self.a + 0x6D2B79F5) & M
        t = ((a ^ (a >> 15)) * (1 | a)) & M
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & M)) & M) ^ t
        return ((t ^ (t >> 14)) & M) / 4294967296

    def n(self):
        x = self.u() or 1e-12
        y = self.u()
        return math.sqrt(-2*math.log(x)) * math.cos(2*math.pi*y)


def fluks_pada_jam(jam, k, b, aR, P, u1, u2, n=120):
    """Fluks model pada waktu `jam` (jam dari tengah transit)."""
    fase = 2*math.pi*(jam/24)/P
    x, y = aR*math.sin(fase), b*math.cos(fase)
    return fluks(math.sqrt(x*x + y*y), k, u1, u2, n) if math.cos(fase) > 0 else 1.0


def jendela_jam(k, aR, P):
    """Setengah lebar jendela waktu (jam) yang dipakai simulator web app."""
    s = min(1.0, 1.35*(1 + k)/aR)
    return max(0.5, 24*P/(2*math.pi)*math.asin(s))


def buat_observasi(k, b, aR, P, u1, u2, cdpp, biji=1, h=None, hari_amat=1460):
    """Data terlipat ala Kepler (kadens 29,4 menit, derau putih dari CDPP), sama dengan web app.
    Mengembalikan dict: t, f (titik yang digambar), sig, dan bin (t, f, s) dari seluruh titik misi."""
    h = jendela_jam(k, aR, P) if h is None else h
    r = Acak(biji)
    sn = snr_deteksi(k, b, aR, P, u1, u2, cdpp, hari_amat, 0.9)
    kadens = 29.4/60
    sig = cdpp*1e-6*math.sqrt(6.5/kadens)
    n_asli = max(sn['n_transit'], 0) * (2*h/kadens)
    if n_asli < 1:
        return None
    n_gambar = min(2200, max(30, math.floor(n_asli + 0.5)))   # pembulatan seperti Math.round di JS
    t, f = [], []
    for _ in range(n_gambar):
        jam = -h + 2*h*r.u()
        t.append(jam)
        f.append(fluks_pada_jam(jam, k, b, aR, P, u1, u2, 90) + sig*r.n())
    nb = min(60, max(12, math.floor(n_asli/3 + 0.5)))
    sig_bin = sig / math.sqrt(max(1, n_asli/nb))
    bt, bf, bs = [], [], []
    for j in range(nb):
        tb = -h + (j + 0.5)*2*h/nb
        bt.append(tb)
        bf.append(fluks_pada_jam(tb, k, b, aR, P, u1, u2, 150) + sig_bin*r.n())
        bs.append(sig_bin)
    return dict(t=np.array(t), f=np.array(f), sig=sig, n_asli=math.floor(n_asli + 0.5), n_transit=sn['n_transit'],
                bin=dict(t=np.array(bt), f=np.array(bf), s=np.array(bs)))


def chi2(t, f, s, k, b, aR, P, u1, u2, n=100):
    """Chi-kuadrat data (t jam, f, s) terhadap model."""
    return float(sum(((fi - fluks_pada_jam(ti, k, b, aR, P, u1, u2, n)) / si)**2 for ti, fi, si in zip(t, f, s)))
