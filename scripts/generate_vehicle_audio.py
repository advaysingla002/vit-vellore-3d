"""
Multi-layer 44.1 kHz 16-bit mono WAV vehicle audio synthesizer for VIT Vellore Godot 4.7.
Synthesizes seamless zero-crossing harmonic loops & crisp one-shot transients into
./godot_vit_campus/assets/audio/vehicles/.
"""

import math
import os
import wave
import numpy as np

SR = 44100
OUT_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "godot_vit_campus",
    "assets",
    "audio",
    "vehicles",
)
AMBIENT_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "godot_vit_campus",
    "assets",
    "audio",
    "ambient",
)


def q_freq(freq_hz: float, duration_s: float) -> float:
    """Snap frequency to an exact integer number of cycles inside duration_s for seamless loops."""
    cycles = max(1, int(round(freq_hz * duration_s)))
    return cycles / duration_s


def loop_noise(duration_s: float, seed: int, low_hz: float, high_hz: float) -> np.ndarray:
    """Generate seamlessly looping band-limited noise via FFT brickwall spectral synthesis."""
    rng = np.random.default_rng(seed)
    n = int(round(duration_s * SR))
    white = rng.standard_normal(n)
    spec = np.fft.rfft(white)
    freqs = np.fft.rfftfreq(n, d=1.0 / SR)
    mask = np.zeros_like(freqs)
    in_band = (freqs >= low_hz) & (freqs <= high_hz)
    # Smooth cosine rolloff at band edges for natural acoustic filtering
    mask[in_band] = 1.0
    bw = max(20.0, (high_hz - low_hz) * 0.25)
    low_edge = (freqs >= max(1.0, low_hz - bw)) & (freqs < low_hz)
    if np.any(low_edge):
        mask[low_edge] = 0.5 * (1.0 - np.cos(np.pi * (freqs[low_edge] - (low_hz - bw)) / bw))
    high_edge = (freqs > high_hz) & (freqs <= high_hz + bw)
    if np.any(high_edge):
        mask[high_edge] = 0.5 * (1.0 + np.cos(np.pi * (freqs[high_edge] - high_hz) / bw))
    # Pink tilt 1 / sqrt(f)
    tilt = 1.0 / np.sqrt(np.maximum(freqs, 25.0))
    filtered = np.fft.irfft(spec * mask * tilt, n=n)
    mx = np.max(np.abs(filtered)) + 1e-9
    return filtered / mx


def harmonic_engine(
    duration_s: float,
    base_hz: float,
    harmonics: list[tuple[float, float]],
    lfo_hz: float = 0.0,
    lfo_depth: float = 0.0,
    drive: float = 1.6,
    noise_amt: float = 0.06,
    noise_band: tuple[float, float] = (140.0, 1400.0),
    seed: int = 1,
) -> np.ndarray:
    n = int(round(duration_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    f0 = q_freq(base_hz, duration_s)

    if lfo_hz > 0.0 and lfo_depth > 0.0:
        flfo = q_freq(lfo_hz, duration_s)
        # Integer-cycle phase modulation prevents wrap discontinuity
        phase_base = 2.0 * np.pi * f0 * t + lfo_depth * np.sin(2.0 * np.pi * flfo * t)
        amp_mod = 1.0 + 0.14 * np.sin(2.0 * np.pi * flfo * t + 0.6)
    else:
        phase_base = 2.0 * np.pi * f0 * t
        amp_mod = 1.0

    sig = np.zeros(n, dtype=np.float64)
    for mult, weight in harmonics:
        # Enforce integer mult cycles for seamless loop
        sig += weight * np.sin(phase_base * mult + (mult * 0.37))

    sig *= amp_mod
    if noise_amt > 0.0:
        sig += noise_amt * loop_noise(duration_s, seed, noise_band[0], noise_band[1])

    # Warm analog exhaust saturation (soft tanh curve, no harsh square clipping)
    sig = np.tanh(sig * drive)
    sig -= np.mean(sig)
    return sig


def save_wav(filename: str, samples: np.ndarray, peak: float = 0.86, fade_oneshot: bool = False, out_dir: str = OUT_DIR) -> None:
    arr = np.array(samples, dtype=np.float64)
    arr -= np.mean(arr) * (1.0 if fade_oneshot else 0.0)
    if fade_oneshot:
        fi = min(int(0.004 * SR), len(arr) // 4)
        fo = min(int(0.020 * SR), len(arr) // 3)
        if fi > 0:
            arr[:fi] *= np.linspace(0.0, 1.0, fi)
        if fo > 0:
            arr[-fo:] *= np.linspace(1.0, 0.0, fo)
    mx = np.max(np.abs(arr)) + 1e-9
    arr = np.clip(arr * (peak / mx), -0.98, 0.98)
    pcm = (arr * 32767.0).astype(np.int16)
    path = os.path.join(out_dir, filename)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def generate_supercar() -> None:
    # A. Deep, aggressive "Sigma" Flat-Plane V8 / V12 (chest-rattling low-end + metallic snarl)
    # Idle (~850 RPM): deep menacing 38 Hz sub-bass lope + low-mid exhaust resonance
    idle = harmonic_engine(
        2.0,
        38.0,
        [(0.5, 0.55), (1.0, 1.0), (1.5, 0.58), (2.0, 0.86), (3.0, 0.54), (4.0, 0.30), (5.0, 0.16)],
        lfo_hz=5.0,
        lfo_depth=0.26,
        drive=2.35,
        noise_amt=0.09,
        noise_band=(55.0, 620.0),
        seed=11,
    )
    save_wav("supercar_idle.wav", idle, 0.88)

    # Mid (~3600 RPM): muscular baritone V8/V12 snarl rich in sub-harmonics & deep intake roar
    mid = harmonic_engine(
        1.6,
        96.0,
        [(0.5, 0.44), (1.0, 1.0), (1.5, 0.52), (2.0, 0.96), (3.0, 0.70), (4.0, 0.44), (5.0, 0.22), (6.0, 0.14)],
        lfo_hz=7.5,
        lfo_depth=0.10,
        drive=2.25,
        noise_amt=0.10,
        noise_band=(110.0, 1650.0),
        seed=12,
    )
    save_wav("supercar_mid.wav", mid, 0.88)

    # High (~7600 RPM): screaming exotic supercar howl anchored by thick muscular low-mid weight
    high = harmonic_engine(
        1.5,
        188.0,
        [(0.5, 0.36), (1.0, 1.0), (1.5, 0.42), (2.0, 0.94), (3.0, 0.72), (4.0, 0.46), (5.0, 0.24)],
        lfo_hz=12.0,
        lfo_depth=0.05,
        drive=2.15,
        noise_amt=0.11,
        noise_band=(260.0, 2900.0),
        seed=13,
    )
    save_wav("supercar_high.wav", high, 0.88)

    # Heavy DCT ignition-cut upshift bark (0.36s: 55ms drop -> deep punchy BRAP! chest crack)
    dur = 0.36
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq_env = np.where(t < 0.055, 195.0 - 950.0 * t, 112.0 + 55.0 * np.exp(-(t - 0.055) * 13.0))
    phase = 2.0 * np.pi * np.cumsum(freq_env) / SR
    core = 1.0 * np.sin(phase) + 0.88 * np.sin(2.0 * phase) + 0.60 * np.sin(3.0 * phase) + 0.35 * np.sin(4.0 * phase) + 0.45 * np.sin(0.5 * phase)
    cut_dip = np.where(t < 0.052, np.maximum(0.10, 1.0 - t / 0.028), 1.0)
    bark_env = np.where(t >= 0.052, np.exp(-(t - 0.052) * 7.8), 0.25)
    pop_noise = loop_noise(dur, 14, 75.0, 1900.0) * np.exp(-((t - 0.068) ** 2) / (2.0 * 0.018**2)) * 1.75
    shift_up = np.tanh((core * cut_dip * bark_env + pop_noise) * 2.4)
    save_wav("supercar_shift_up.wav", shift_up, 0.92, fade_oneshot=True)

    # Deep auto rev-match downshift throttle blip + cannon twin exhaust pops (0.50s)
    dur_d = 0.50
    nd = int(dur_d * SR)
    td = np.arange(nd) / SR
    f_dn = 98.0 + 96.0 * np.exp(-((td - 0.09) ** 2) / (2.0 * 0.058**2))
    ph_d = 2.0 * np.pi * np.cumsum(f_dn) / SR
    blip = (0.45 * np.sin(0.5 * ph_d) + np.sin(ph_d) + 0.9 * np.sin(2 * ph_d) + 0.55 * np.sin(3 * ph_d)) * np.exp(-td * 4.0)
    nz = loop_noise(dur_d, 15, 70.0, 1800.0)
    pops = (
        np.exp(-((td - 0.19) ** 2) / (2.0 * 0.016**2)) * 1.65
        + np.exp(-((td - 0.31) ** 2) / (2.0 * 0.018**2)) * 1.25
    ) * nz
    save_wav("supercar_shift_down.wav", np.tanh((blip * 1.05 + pops * 1.8) * 2.2), 0.90, fade_oneshot=True)

    # Deep cold-start Ferrari roar -> settles to menacing idle (0.98s)
    dur_s = 0.98
    ns = int(dur_s * SR)
    ts = np.arange(ns) / SR
    crank = (np.sin(2 * np.pi * 21.0 * ts) * 0.5 + 0.5) * np.where(ts < 0.26, 1.0, 0.0)
    crank_tone = np.sin(2 * np.pi * 68.0 * ts) * crank * 0.50
    flare_f = np.where(ts < 0.24, 36.0, 42.0 + 108.0 * np.exp(-(ts - 0.28) * 4.8))
    ph_s = 2.0 * np.pi * np.cumsum(flare_f) / SR
    bark = (0.48 * np.sin(0.5 * ph_s) + np.sin(ph_s) + 0.88 * np.sin(2 * ph_s) + 0.62 * np.sin(3 * ph_s) + 0.34 * np.sin(4 * ph_s))
    bark *= np.where(ts < 0.22, ts / 0.22, np.exp(-(ts - 0.25) * 1.9))
    save_wav("supercar_startup.wav", np.tanh((crank_tone + bark * 1.3) * 2.1), 0.90, fade_oneshot=True)


def generate_sedan_and_ambulance() -> None:
    # Deeper, richer sporty V6 street saloon tone
    save_wav(
        "sedan_idle.wav",
        harmonic_engine(2.0, 35.0, [(0.5, 0.42), (1.0, 1.0), (2.0, 0.68), (3.0, 0.34), (4.0, 0.16)], 4.0, 0.09, 1.65, 0.05, (60, 480), 21),
        0.82,
    )
    save_wav(
        "sedan_mid.wav",
        harmonic_engine(1.6, 82.0, [(0.5, 0.35), (1.0, 1.0), (2.0, 0.78), (3.0, 0.48), (4.0, 0.22)], 0.0, 0.0, 1.75, 0.07, (95, 1100), 22),
        0.85,
    )
    save_wav(
        "sedan_high.wav",
        harmonic_engine(1.5, 152.0, [(0.5, 0.28), (1.0, 1.0), (2.0, 0.80), (3.0, 0.50), (4.0, 0.24)], 0.0, 0.0, 1.80, 0.08, (180, 1900), 23),
        0.86,
    )

    # Smooth punchy automatic sedan shift
    dur = 0.28
    t = np.arange(int(dur * SR)) / SR
    f_sh = 122.0 - 42.0 * (1.0 - np.exp(-t * 14.0))
    ph = 2.0 * np.pi * np.cumsum(f_sh) / SR
    sh = (0.35 * np.sin(0.5 * ph) + np.sin(ph) + 0.65 * np.sin(2 * ph) + 0.30 * np.sin(3 * ph)) * (1.0 - 0.45 * np.exp(-((t - 0.06) ** 2) / (2 * 0.03**2)))
    save_wav("sedan_shift.wav", np.tanh(sh * np.exp(-t * 4.5) * 1.75), 0.82, fade_oneshot=True)

    # Ambulance two-tone / wail siren (2.0s exact seamless loop)
    dur_sir = 2.0
    t_sir = np.arange(int(dur_sir * SR)) / SR
    # Classic European/Indian Hi-Lo emergency horn alternating smoothly every 0.5s
    hi = (np.sin(2 * np.pi * q_freq(770.0, dur_sir) * t_sir) + 0.35 * np.sin(2 * np.pi * q_freq(1540.0, dur_sir) * t_sir))
    lo = (np.sin(2 * np.pi * q_freq(580.0, dur_sir) * t_sir) + 0.35 * np.sin(2 * np.pi * q_freq(1160.0, dur_sir) * t_sir))
    blend = 0.5 + 0.5 * np.tanh(8.0 * np.sin(2 * np.pi * 1.0 * t_sir))
    siren = hi * blend + lo * (1.0 - blend)
    save_wav("ambulance_siren.wav", np.tanh(siren * 1.25), 0.84)


def generate_bus() -> None:
    # Heavy diesel chug & clatter (45-150 Hz) + mechanical tick
    t_i = np.arange(int(2.0 * SR)) / SR
    clatter = (0.5 + 0.5 * np.sin(2 * np.pi * 18.0 * t_i)) ** 4 * loop_noise(2.0, 31, 450.0, 1800.0) * 0.22
    bus_idle = harmonic_engine(2.0, 36.0, [(1.0, 1.0), (2.0, 0.82), (3.0, 0.52), (4.0, 0.35)], 9.0, 0.18, 1.75, 0.10, (55.0, 420.0), 32)
    save_wav("bus_idle.wav", np.tanh((bus_idle + clatter) * 1.25), 0.85)

    # Diesel load pull + subtle turbocharger spool whine
    t_l = np.arange(int(1.8 * SR)) / SR
    diesel_pull = harmonic_engine(1.8, 72.0, [(1.0, 1.0), (2.0, 0.85), (3.0, 0.62), (4.0, 0.38)], 6.0, 0.08, 1.85, 0.14, (80.0, 900.0), 33)
    turbo = 0.18 * np.sin(2 * np.pi * q_freq(1850.0, 1.8) * t_l) + 0.08 * np.sin(2 * np.pi * q_freq(3700.0, 1.8) * t_l)
    save_wav("bus_load.wav", np.tanh((diesel_pull + turbo) * 1.25), 0.86)

    # Commercial gearbox clunk + short turbo wastegate sigh (0.42s)
    dur_bs = 0.42
    t_bs = np.arange(int(dur_bs * SR)) / SR
    clunk = np.sin(2 * np.pi * 92.0 * t_bs) * np.exp(-t_bs * 28.0) * 1.1
    wastegate = loop_noise(dur_bs, 34, 1400.0, 5400.0) * np.exp(-((t_bs - 0.12) ** 2) / (2 * 0.06**2)) * 0.85
    save_wav("bus_shift.wav", np.tanh((clunk + wastegate) * 1.5), 0.85, fade_oneshot=True)

    # Pneumatic air-brake PSSSH! (0.55s)
    dur_ab = 0.55
    t_ab = np.arange(int(dur_ab * SR)) / SR
    hiss = loop_noise(dur_ab, 35, 1800.0, 9200.0)
    env_ab = (1.0 - np.exp(-t_ab * 95.0)) * np.exp(-t_ab * 5.8)
    save_wav("bus_airbrake.wav", hiss * env_ab, 0.88, fade_oneshot=True)


def generate_motorbike_and_scooter() -> None:
    # Sport Motorbike inline-4
    save_wav(
        "bike_idle.wav",
        harmonic_engine(2.0, 74.0, [(1.0, 1.0), (2.0, 0.72), (3.0, 0.42), (4.0, 0.22)], 8.0, 0.14, 1.65, 0.06, (160, 1400), 41),
        0.82,
    )
    save_wav(
        "bike_mid.wav",
        harmonic_engine(1.6, 185.0, [(1.0, 1.0), (2.0, 0.88), (3.0, 0.54), (4.0, 0.30)], 0.0, 0.0, 1.75, 0.07, (380, 3200), 42),
        0.85,
    )
    save_wav(
        "bike_high.wav",
        harmonic_engine(1.5, 360.0, [(1.0, 0.95), (2.0, 0.92), (3.0, 0.62), (4.0, 0.34)], 0.0, 0.0, 1.80, 0.09, (650, 4800), 43),
        0.86,
    )

    # Race quickshifter up (0.24s)
    dur_qu = 0.24
    t_qu = np.arange(int(dur_qu * SR)) / SR
    f_qu = np.where(t_qu < 0.04, 380.0, 240.0 + 60.0 * np.exp(-(t_qu - 0.04) * 16.0))
    ph_qu = 2.0 * np.pi * np.cumsum(f_qu) / SR
    cut_q = np.where(t_qu < 0.038, 0.12, np.exp(-(t_qu - 0.038) * 11.0))
    pop_q = loop_noise(dur_qu, 44, 240.0, 3600.0) * np.exp(-((t_qu - 0.048) ** 2) / (2 * 0.012**2))
    save_wav("bike_shift_up.wav", np.tanh(((np.sin(ph_qu) + 0.7 * np.sin(2 * ph_qu)) * cut_q + pop_q * 1.2) * 1.9), 0.88, fade_oneshot=True)

    # High-RPM rev-match down (0.34s)
    dur_qd = 0.34
    t_qd = np.arange(int(dur_qd * SR)) / SR
    f_qd = 210.0 + 185.0 * np.exp(-((t_qd - 0.08) ** 2) / (2 * 0.045**2))
    ph_qd = 2.0 * np.pi * np.cumsum(f_qd) / SR
    blip_q = (np.sin(ph_qd) + 0.75 * np.sin(2 * ph_qd) + 0.4 * np.sin(3 * ph_qd)) * np.exp(-t_qd * 6.5)
    save_wav("bike_shift_down.wav", np.tanh(blip_q * 1.8), 0.85, fade_oneshot=True)

    # Campus Scooter (CVT Activa / Vespa)
    save_wav(
        "scooter_idle.wav",
        harmonic_engine(2.0, 48.0, [(1.0, 1.0), (2.0, 0.62), (3.0, 0.30)], 11.0, 0.15, 1.5, 0.05, (110, 900), 45),
        0.78,
    )
    t_sc = np.arange(int(1.6 * SR)) / SR
    cvt_whine = 0.22 * np.sin(2 * np.pi * q_freq(620.0, 1.6) * t_sc)
    sc_base = harmonic_engine(1.6, 108.0, [(1.0, 1.0), (2.0, 0.68), (3.0, 0.38)], 0.0, 0.0, 1.55, 0.07, (180, 1500), 46)
    save_wav("scooter_cvt.wav", np.tanh((sc_base + cvt_whine) * 1.25), 0.82)


def generate_bicycle() -> None:
    # Rhythmic chain drive & bottom-bracket whir (1.6s seamless)
    t_p = np.arange(int(1.6 * SR)) / SR
    cadence = 0.55 + 0.45 * np.sin(2 * np.pi * q_freq(2.5, 1.6) * t_p)
    chain_whir = loop_noise(1.6, 51, 900.0, 4200.0) * 0.55 + 0.35 * np.sin(2 * np.pi * q_freq(180.0, 1.6) * t_p)
    save_wav("cycle_pedal.wav", chain_whir * cadence, 0.72)

    # Crisp metallic rear freehub ratchet ticking (1.0s exact 16 ticks)
    t_fh = np.arange(int(1.0 * SR)) / SR
    clicks = np.zeros_like(t_fh)
    for idx in range(16):
        pos = int((idx / 16.0) * SR)
        seg_len = min(int(0.018 * SR), len(clicks) - pos)
        ts = np.arange(seg_len) / SR
        ping = (np.sin(2 * np.pi * 3400.0 * ts) * 0.7 + np.sin(2 * np.pi * 6200.0 * ts) * 0.4) * np.exp(-ts * 420.0)
        clicks[pos : pos + seg_len] += ping
    save_wav("cycle_freehub.wav", clicks, 0.80)

    # Derailleur click-clack (0.22s)
    dur_cs = 0.22
    t_cs = np.arange(int(dur_cs * SR)) / SR
    c1 = (np.sin(2 * np.pi * 2200.0 * t_cs) + loop_noise(dur_cs, 52, 1200.0, 6000.0)) * np.exp(-((t_cs - 0.03) ** 2) / (2 * 0.006**2))
    c2 = (np.sin(2 * np.pi * 1650.0 * t_cs) + loop_noise(dur_cs, 53, 800.0, 4500.0)) * np.exp(-((t_cs - 0.11) ** 2) / (2 * 0.008**2))
    save_wav("cycle_shift.wav", c1 + 0.85 * c2, 0.82, fade_oneshot=True)

    # Subtle rim brake rub (1.2s)
    t_cb = np.arange(int(1.2 * SR)) / SR
    rub = loop_noise(1.2, 54, 1400.0, 5200.0) * 0.65 + 0.35 * np.sin(2 * np.pi * q_freq(2450.0, 1.2) * t_cb) * loop_noise(1.2, 55, 4.0, 18.0)
    save_wav("cycle_brake.wav", rub, 0.70)

    # Classic bright metallic bicycle bell Tring-Tring! (0.75s)
    dur_b = 0.75
    t_b = np.arange(int(dur_b * SR)) / SR
    strike1 = np.exp(-np.maximum(0.0, t_b - 0.02) * 7.5) * np.where(t_b >= 0.02, 1.0, 0.0)
    strike2 = np.exp(-np.maximum(0.0, t_b - 0.19) * 6.0) * np.where(t_b >= 0.19, 1.0, 0.0)
    bell_tone = np.sin(2 * np.pi * 2680.0 * t_b) + 0.65 * np.sin(2 * np.pi * 5390.0 * t_b) + 0.35 * np.sin(2 * np.pi * 8040.0 * t_b)
    save_wav("cycle_bell.wav", bell_tone * (strike1 + strike2), 0.86, fade_oneshot=True)


def generate_shared_effects() -> None:
    # Tire screech seamless loop (1.6s)
    t_ts = np.arange(int(1.6 * SR)) / SR
    squeal = (
        0.55 * np.sin(2 * np.pi * q_freq(1180.0, 1.6) * t_ts)
        + 0.45 * np.sin(2 * np.pi * q_freq(1760.0, 1.6) * t_ts)
        + 0.35 * loop_noise(1.6, 61, 1000.0, 3600.0)
    )
    wobble = 0.78 + 0.22 * np.sin(2 * np.pi * q_freq(8.0, 1.6) * t_ts)
    save_wav("tire_screech.wav", squeal * wobble, 0.82)

    # Lift-off exhaust overrun pops/crackles (0.52s)
    dur_ec = 0.52
    t_ec = np.arange(int(dur_ec * SR)) / SR
    nz_ec = loop_noise(dur_ec, 62, 180.0, 3400.0)
    pops = np.zeros_like(t_ec)
    for center, amp in [(0.05, 1.0), (0.14, 0.75), (0.26, 0.85), (0.39, 0.60)]:
        pops += amp * np.exp(-((t_ec - center) ** 2) / (2 * 0.011**2))
    save_wav("exhaust_crackle.wav", np.tanh(nz_ec * pops * 2.2), 0.84, fade_oneshot=True)

    # Horns (one-shot crisp dual-tone / air / bike horn)
    dur_h = 0.45
    t_h = np.arange(int(dur_h * SR)) / SR
    env_h = (1.0 - np.exp(-t_h * 90.0)) * np.where(t_h > dur_h - 0.05, np.maximum(0.0, (dur_h - t_h) / 0.05), 1.0)

    hc = (np.sin(2 * np.pi * 405.0 * t_h) + np.sin(2 * np.pi * 508.0 * t_h) + 0.3 * np.sin(2 * np.pi * 1016.0 * t_h)) * env_h
    save_wav("horn_car.wav", np.tanh(hc * 1.1), 0.84, fade_oneshot=True)

    hb = (np.sin(2 * np.pi * 185.0 * t_h) + np.sin(2 * np.pi * 233.0 * t_h) + 0.45 * np.sin(2 * np.pi * 466.0 * t_h)) * env_h
    save_wav("horn_bus.wav", np.tanh(hb * 1.3), 0.86, fade_oneshot=True)

    hk = (np.sin(2 * np.pi * 585.0 * t_h) + 0.45 * np.sin(2 * np.pi * 1170.0 * t_h)) * env_h
    save_wav("horn_bike.wav", np.tanh(hk * 1.15), 0.82, fade_oneshot=True)


def generate_helicopter() -> None:
    # Executive Helicopter: turboshaft core whine + chest-thumping twin-blade rotor chop
    # 1. Ground Idle Rotor Chop (2.0s exact 11.0 Hz blade passes)
    dur_i = 2.0
    t_i = np.arange(int(dur_i * SR)) / SR
    chop_env_i = np.power(0.5 + 0.5 * np.sin(2.0 * np.pi * q_freq(11.0, dur_i) * t_i), 3.2)
    rotor_sub_i = np.sin(2.0 * np.pi * q_freq(33.0, dur_i) * t_i) * 0.75 + np.sin(2.0 * np.pi * q_freq(66.0, dur_i) * t_i) * 0.45
    blade_air_i = loop_noise(dur_i, 71, 65.0, 720.0) * (0.28 + 0.92 * chop_env_i)
    save_wav("heli_rotor_idle.wav", np.tanh((rotor_sub_i * (0.45 + 0.55 * chop_env_i) + blade_air_i) * 1.7), 0.88)

    # 2. Full-Flight Aggressive Rotor WHOP-WHOP-WHOP (2.0s exact 24.0 Hz twin-blade slap)
    dur_f = 2.0
    t_f = np.arange(int(dur_f * SR)) / SR
    blade_hz = q_freq(24.0, dur_f)
    slap_pulse = np.power(0.5 + 0.5 * np.sin(2.0 * np.pi * blade_hz * t_f), 4.2)
    bass_thump = (
        0.95 * np.sin(2.0 * np.pi * q_freq(48.0, dur_f) * t_f)
        + 0.70 * np.sin(2.0 * np.pi * q_freq(72.0, dur_f) * t_f)
        + 0.42 * np.sin(2.0 * np.pi * q_freq(96.0, dur_f) * t_f)
    )
    tail_buzz = 0.22 * np.sin(2.0 * np.pi * q_freq(144.0, dur_f) * t_f)
    vortex_slap = loop_noise(dur_f, 72, 95.0, 1450.0) * (0.22 + 1.05 * slap_pulse)
    save_wav("heli_rotor_flight.wav", np.tanh((bass_thump * (0.38 + 0.82 * slap_pulse) + tail_buzz + vortex_slap) * 1.9), 0.90)

    # 3. Turboshaft Jet Core Whine (1.6s seamless loop)
    dur_t = 1.6
    t_t = np.arange(int(dur_t * SR)) / SR
    whine = (
        0.55 * np.sin(2.0 * np.pi * q_freq(780.0, dur_t) * t_t)
        + 0.35 * np.sin(2.0 * np.pi * q_freq(1560.0, dur_t) * t_t)
        + 0.18 * np.sin(2.0 * np.pi * q_freq(2340.0, dur_t) * t_t)
    )
    jet_rush = loop_noise(dur_t, 73, 550.0, 4200.0) * 0.45
    save_wav("heli_turbine.wav", np.tanh((whine + jet_rush) * 1.2), 0.78)

    # 4. Turbine & Rotor Spool-Up Startup (1.5s one-shot)
    dur_s = 1.5
    t_s = np.arange(int(dur_s * SR)) / SR
    spool_f = 220.0 + 560.0 * (1.0 - np.exp(-t_s * 2.1))
    ph_t = 2.0 * np.pi * np.cumsum(spool_f) / SR
    spool_jet = (0.65 * np.sin(ph_t) + 0.35 * np.sin(2.0 * ph_t)) * np.minimum(1.0, t_s / 0.25)
    rotor_rate = 3.0 + 18.0 * (t_s / dur_s) ** 1.4
    ph_r = 2.0 * np.pi * np.cumsum(rotor_rate) / SR
    chop_s = np.power(0.5 + 0.5 * np.sin(ph_r), 3.0) * loop_noise(dur_s, 74, 70.0, 950.0) * np.minimum(1.0, t_s / 0.35)
    save_wav("heli_startup.wav", np.tanh((spool_jet * 0.75 + chop_s * 1.25) * 1.5), 0.88, fade_oneshot=True)

    # 5. Aviation Dual-Tone Horn / Chime (0.45s)
    dur_hh = 0.45
    t_hh = np.arange(int(dur_hh * SR)) / SR
    env_hh = (1.0 - np.exp(-t_hh * 85.0)) * np.where(t_hh > dur_hh - 0.05, np.maximum(0.0, (dur_hh - t_hh) / 0.05), 1.0)
    hh = (np.sin(2 * np.pi * 523.25 * t_hh) + 0.75 * np.sin(2 * np.pi * 659.25 * t_hh) + 0.35 * np.sin(2 * np.pi * 1046.5 * t_hh)) * env_hh
    save_wav("heli_horn.wav", np.tanh(hh * 1.2), 0.84, fade_oneshot=True)


def _synth_chirp_note(
    t: np.ndarray,
    start: float,
    dur: float,
    f_start: float,
    f_peak: float,
    f_end: float,
    vib_hz: float = 0.0,
    vib_depth: float = 0.0,
) -> np.ndarray:
    mask = (t >= start) & (t <= start + dur)
    if not np.any(mask):
        return np.zeros_like(t)
    u = np.zeros_like(t)
    u[mask] = (t[mask] - start) / dur
    # Fast pitch arch + optional melodic trill vibrato
    f_inst = np.where(
        u < 0.45,
        f_start + (f_peak - f_start) * np.sin((u / 0.45) * (np.pi * 0.5)),
        f_peak + (f_end - f_peak) * ((u - 0.45) / 0.55),
    )
    if vib_hz > 0.0 and vib_depth > 0.0:
        f_inst = f_inst + vib_depth * np.sin(2.0 * np.pi * vib_hz * (t - start))
    ph = 2.0 * np.pi * np.cumsum(np.where(mask, f_inst, 0.0)) / SR
    env = np.where(mask, np.sin(np.pi * np.clip(u, 0.0, 1.0)) ** 0.75, 0.0)
    tone = (np.sin(ph) + 0.24 * np.sin(2.0 * ph) + 0.07 * np.sin(3.0 * ph)) * env
    return tone


def generate_birds() -> None:
    os.makedirs(AMBIENT_DIR, exist_ok=True)
    # 1. Cheerful Sparrow Double-Chirp + Quick Trill (1.15s)
    t1 = np.arange(int(1.15 * SR)) / SR
    s1 = (
        _synth_chirp_note(t1, 0.05, 0.13, 2900.0, 4600.0, 3400.0)
        + _synth_chirp_note(t1, 0.24, 0.14, 3100.0, 5050.0, 3700.0)
        + _synth_chirp_note(t1, 0.50, 0.28, 3300.0, 4450.0, 3900.0, vib_hz=36.0, vib_depth=320.0)
    )
    save_wav("bird_chirp_1.wav", s1, 0.80, fade_oneshot=True, out_dir=AMBIENT_DIR)

    # 2. Songbird Rapid Triple Warble (1.25s)
    t2 = np.arange(int(1.25 * SR)) / SR
    s2 = (
        _synth_chirp_note(t2, 0.04, 0.11, 2500.0, 3950.0, 2950.0)
        + _synth_chirp_note(t2, 0.20, 0.18, 2800.0, 4800.0, 3200.0, vib_hz=28.0, vib_depth=240.0)
        + _synth_chirp_note(t2, 0.45, 0.12, 3400.0, 5200.0, 4300.0)
        + _synth_chirp_note(t2, 0.65, 0.26, 2700.0, 4200.0, 3000.0, vib_hz=32.0, vib_depth=280.0)
    )
    save_wav("bird_chirp_2.wav", s2, 0.80, fade_oneshot=True, out_dir=AMBIENT_DIR)

    # 3. Indian Bulbul / Myna Sweet Melodic Whistle Phrase (1.40s)
    t3 = np.arange(int(1.40 * SR)) / SR
    s3 = (
        _synth_chirp_note(t3, 0.06, 0.22, 1850.0, 3100.0, 2450.0)
        + _synth_chirp_note(t3, 0.34, 0.24, 2250.0, 3650.0, 2900.0, vib_hz=22.0, vib_depth=180.0)
        + _synth_chirp_note(t3, 0.70, 0.20, 2600.0, 4100.0, 3350.0)
    )
    save_wav("bird_chirp_3.wav", s3, 0.82, fade_oneshot=True, out_dir=AMBIENT_DIR)

    # 4. Crisp High Canopy Tweeter Burst (1.05s)
    t4 = np.arange(int(1.05 * SR)) / SR
    s4 = (
        _synth_chirp_note(t4, 0.04, 0.09, 3600.0, 5600.0, 4200.0)
        + _synth_chirp_note(t4, 0.16, 0.09, 3700.0, 5800.0, 4400.0)
        + _synth_chirp_note(t4, 0.28, 0.10, 3800.0, 5950.0, 4500.0)
        + _synth_chirp_note(t4, 0.48, 0.22, 3200.0, 5100.0, 3800.0, vib_hz=40.0, vib_depth=350.0)
    )
    save_wav("bird_chirp_4.wav", s4, 0.78, fade_oneshot=True, out_dir=AMBIENT_DIR)


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    generate_supercar()
    generate_sedan_and_ambulance()
    generate_bus()
    generate_motorbike_and_scooter()
    generate_bicycle()
    generate_shared_effects()
    generate_helicopter()
    generate_birds()
    files = sorted(f for f in os.listdir(OUT_DIR) if f.endswith(".wav"))
    bird_files = sorted(f for f in os.listdir(AMBIENT_DIR) if f.endswith(".wav"))
    print(f"Generated {len(files)} vehicle WAVs and {len(bird_files)} bird WAVs")


if __name__ == "__main__":
    main()
