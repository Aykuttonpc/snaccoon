"""Instruments, mixing desk and mastering shared by the sound scripts; everything is computed, nothing is recorded."""
import os
import re
import subprocess
import wave

import numpy as np

SR = 44100
TAU = 2 * np.pi
rng = np.random.default_rng(5)
STEPS = {"c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11}


def midi(name):
    m = re.fullmatch(r"([a-g])([#b]?)(\d)", name)
    return STEPS[m[1]] + {"": 0, "#": 1, "b": -1}[m[2]] + 12 * (int(m[3]) + 1)


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def clock(length):
    return np.arange(max(1, int(length * SR))) / SR


def edges(x, attack=.002, release=.02):
    a, r = min(len(x), max(1, int(attack * SR))), min(len(x), max(1, int(release * SR)))
    x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    x[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return x


def filt(x, low=None, high=None, circular=False):
    """Two-pole causal filters: `low` cuts below it, `high` cuts above it."""
    n = x.shape[-1]
    size = n if circular else 2 ** int(np.ceil(np.log2(n + SR // 8)))
    f = np.fft.rfftfreq(size, 1 / SR)
    h = np.ones(len(f), complex)
    if low:
        s = 1j * f / low
        h *= s * s / (1 + 1.414 * s + s * s)
    if high:
        s = 1j * f / high
        h /= 1 + 1.414 * s + s * s
    return np.fft.irfft(np.fft.rfft(x, size) * h, size)[..., :n]


def hiss(length, low, high, decay):
    t = clock(length)
    return edges(filt(rng.standard_normal(len(t)), low, high) * np.exp(-decay * t), .0008, .01)


def glide(points, length):
    t = clock(length)
    return np.exp(np.interp(t, [p[0] for p in points], np.log([p[1] for p in points])))


def voice(f, shape):
    """Harmonics of a moving pitch; the ones above hearing range are left out."""
    phase = TAU * np.cumsum(f) / SR
    top = np.max(f)
    return sum(v * np.sin(phase * (k + 1)) for k, v in enumerate(shape) if v and top * (k + 1) < SR * .42)


# ---- strings and bars: partials that die away, high ones first

def string(n, length, bright=.5, decay=3., spot=.22, damp=.012, stiff=.00012):
    f, t = hz(n), clock(length)
    out = np.zeros(len(t))
    for k in range(1, min(28, int(9500 / f)) + 1):
        level = np.sin(np.pi * k * spot) / k ** (1.9 - bright)
        out += level * np.sin(TAU * f * k * (1 + stiff * k * k) * t + k) * np.exp(-(decay + damp * k * k * (f / 110) ** .5 * 8) * t)
    out += .12 * bright * hiss(length, 700, 4200, 130)
    return edges(out, .0012, .03)


def bass(n, length, bright=.35):
    f, t = hz(n), clock(length)
    bend = 1 - .018 * np.exp(-t * 45)
    out = np.zeros(len(t))
    for k in range(1, 15):
        out += np.sin(np.pi * k * .19) / k ** (1.75 - bright) * np.sin(k * TAU * np.cumsum(f * bend) / SR) * np.exp(-(1.7 + .5 * k) * t)
    return edges(np.tanh(out * 1.6) + .16 * hiss(length, 350, 1700, 75), .003, .045)


def finger(n, length):
    """Electric bass with a little snap, so small speakers still hear the line."""
    x = bass(n, length, .85)
    return edges(x + .35 * string(n + 12, length, .8, 9, .11), .002, .035)


def pizz(n, length=.4):
    out = string(n, length, .35, 8.5, .28, .02) + .8 * string(n + .06, length, .25, 7, .35, .02)
    return out + .3 * filt(out, 250, 900)


def uke(n, length=.5):
    return string(n, length, .42, 5.5, .3, .02)


def clav(n, length=.18):
    return edges(np.tanh(2 * string(n, length, 1.05, 6, .09, .008)), .001, .02)


def bars(n, length, ratios, levels, decays):
    f, t = hz(n), clock(length)
    return edges(sum(a * np.sin(TAU * f * r * t) * np.exp(-d * t) for r, a, d in zip(ratios, levels, decays) if f * r < 12000), .0012, .03)


def marimba(n, length=.45):
    return bars(n, length, (1, 3.98, 9.6), (1, .28, .07), (8, 22, 48)) + .1 * hiss(length, 500, 2500, 160)


def vibes(n, length=1.4):
    return bars(n, length, (1, 4, 10.1), (1, .22, .04), (2.6, 7, 26)) * (1 + .22 * np.sin(TAU * 5.6 * clock(length)))


def glock(n, length=.9):
    return bars(n, length, (1, 2.76, 5.4), (1, .24, .06), (5, 11, 26))


def keys(n, length):
    """Electric piano."""
    f, t = hz(n), clock(length)
    mod = 1.35 * np.exp(-5 * t) * np.sin(TAU * f * t) + .16 * np.exp(-16 * t) * np.sin(TAU * f * 14 * t) * (f < 700)
    return edges(np.sin(TAU * f * t + mod) * np.exp(-2.1 * t), .003, .05)


# ---- winds: the tone opens up with the breath

def blown(n, length, reach, slope=.7, scoop=.05, attack=.03, wobble=.006, cry=None, even=1., air=.02):
    f, t = hz(n), clock(length)
    pitch = f * (1 - scoop * np.exp(-t * 38)) * (1 + wobble * np.clip((t - .16) * 5, 0, 1) * np.sin(TAU * 5.4 * t))
    breath = np.clip(t / attack, 0, 1) ** .7 * (.74 + .26 * np.exp(-t * 9)) * np.clip((length - t) / .05, 0, 1) ** .8
    cut = f * 1.4 + reach * breath ** 1.6
    phase = TAU * np.cumsum(pitch) / SR
    out = np.zeros(len(t))
    for k in range(1, min(26, int(11000 / f)) + 1):
        level = k ** -slope / (1 + (k * f / cut) ** 3) * (1 if k % 2 else even)
        if cry is not None:
            level = level * (np.exp(-(np.log2(k * f / cry(t / length)) / .62) ** 2) * 1.9 + .1)
        out += level * np.sin(k * phase + .3 * k)
    return edges((out + air * filt(rng.standard_normal(len(t)), 900, 5000)) * breath, .004, .02)


def horn(n, length):
    return sum(blown(n + d, length, 2600, .62, .035, a) for d, a in ((-.05, .022), (.05, .03))) / 2


def bone(n, length):
    return blown(n, length, 1500, .6, .06, .03)


def sax(n, length):
    return np.tanh(1.7 * blown(n, length, 2100, .55, .045, .028, .009, air=.05))


def reed(n, length):
    return blown(n, length, 1300, .75, .02, .03, .006, even=.22, air=.03)


def plunger(n, length):
    """Trumpet talking through a rubber mute."""
    return 1.4 * blown(n, length, 3000, .45, .06, .03, .012, lambda u: 480 + 1250 * np.sin(np.pi * np.clip(u, 0, 1) ** .8) ** 2)


def whistle(n, length):
    f, t = hz(n), clock(length)
    pitch = f * (1 - .05 * np.exp(-t * 30)) * (1 + .009 * np.clip((t - .12) * 6, 0, 1) * np.sin(TAU * 5.8 * t))
    body = voice(pitch, (1, .07, .025)) + .05 * filt(rng.standard_normal(len(t)), f * .8, f * 1.3)
    return edges(body * (.85 + .15 * np.exp(-6 * t)), .022, .06)


def tuba(n, length):
    return blown(n, length, 520, .8, .05, .025, 0)


# ---- drums

def kick(length=.24, deep=48, punch=125):
    t = clock(length)
    f = deep + punch * np.exp(-34 * t)
    return edges(np.tanh(1.6 * np.sin(TAU * np.cumsum(f) / SR) * np.exp(-11 * t)) + .14 * hiss(length, 1200, 5000, 190), .001, .04)


def snare(length=.2, body=190):
    t = clock(length)
    tone = np.sin(TAU * body * t) * np.exp(-26 * t) + .6 * np.sin(TAU * body * 1.72 * t) * np.exp(-34 * t)
    return edges(np.tanh(tone * .9 + .85 * hiss(length, 1300, 7500, 21)), .001, .03)


def brush(length=.16):
    t = clock(length)
    return edges(hiss(length, 1500, 6500, 16) * np.clip(t / .018, 0, 1), .004, .04)


def rim(length=.09):
    return bars(81, length, (1, 1.93, 3.1), (1, .7, .3), (60, 75, 95)) + .3 * hiss(length, 1500, 6000, 120)


def metal(length, decay, low=5200, high=9500):
    t = clock(length)
    ring = sum(np.sign(np.sin(TAU * f * t + i)) for i, f in enumerate((2183, 2847, 3301, 3989, 5123, 5779))) / 6
    return edges(filt(ring + .7 * rng.standard_normal(len(t)), low, high) * np.exp(-decay * t), .001, .02)


def hat(length=.05):
    return metal(length, 75)


def openhat(length=.26):
    return metal(length, 12)


def ride(length=.7):
    return metal(length, 6.5, 4000, 8500) * .7 + .35 * bars(88, length, (1, 1.51, 2.27), (1, .6, .4), (9, 11, 14))


def crash(length=1.6):
    return metal(length, 3.2, 2600, 8500)


def snap(length=.12):
    return hiss(length, 1400, 3400, 52) + .5 * np.roll(hiss(length, 1100, 2600, 90), int(.009 * SR))


def clap(length=.2):
    out = hiss(length, 850, 4200, 24) * .8
    for d in (.009, .019, .028):
        s = hiss(length - d, 850, 4200, 95)
        out[-len(s):] += s
    return edges(out, .001, .03)


def shaker(length=.07):
    t = clock(length)
    return edges(hiss(length, 4200, 9000, 32) * np.clip(t / .014, 0, 1), .003, .02)


def drum(n, length=.25):
    f, t = hz(n), clock(length)
    return edges(np.sin(TAU * np.cumsum(f * (1 + .28 * np.exp(-42 * t))) / SR) * np.exp(-15 * t) + .16 * hiss(length, 900, 3500, 120), .001, .03)


def block(n=84, length=.09):
    return bars(n, length, (1, 2.42), (1, .3), (44, 70))


# ---- loudness

def weigh(x):
    """Loudness curve of BS.1770, evaluated on the spectrum."""
    f = np.fft.rfftfreq(x.shape[-1], 1 / SR)
    s = 1j * f
    a, b = 1681.97, 38.135
    shelf = (1.58486 * s * s + 1.25872 * (a / .707175) * s + a * a) / (s * s + a / .707175 * s + a * a)
    # `s` is in hertz times j, so both sections keep the usual analog form.
    cut = s * s / (s * s + b / .500327 * s + b * b)
    return np.fft.irfft(np.fft.rfft(x) * shelf * cut, x.shape[-1])


def lufs(x):
    x = np.atleast_2d(x)
    if len(x) == 1:
        x = np.vstack([x, x]) / 2 ** .5
    e = np.sum(weigh(x) ** 2, 0)
    size, hop = int(.4 * SR), int(.1 * SR)
    if len(e) < size:
        e = np.pad(e, (0, size - len(e)))
    total = np.concatenate([[0], np.cumsum(e)])
    starts = np.arange(0, len(e) - size + 1, hop)
    p = (total[starts + size] - total[starts]) / size
    loud = lambda v: -.691 + 10 * np.log10(np.maximum(v, 1e-12))
    p = p[loud(p) > -70]
    if not len(p):
        return -70.
    p = p[loud(p) > loud(p.mean()) - 10]
    return float(loud(p.mean()))


def blur(x, seconds, circular):
    n = len(x)
    size = n if circular else n + SR
    f = np.fft.rfftfreq(size, 1 / SR)
    return np.fft.irfft(np.fft.rfft(x, size) * np.exp(-2 * (np.pi * f * seconds) ** 2), size)[:n]


def up(x, k):
    n = x.shape[-1]
    return np.fft.irfft(np.fft.rfft(x), n * k) * k


def limit(x, ceiling):
    """Peaks between samples count too; the gain moves before the peak arrives, so nothing clips."""
    peak = np.max(np.abs(up(x, 4)), 0).reshape(-1, 4).max(1)
    peak = np.maximum(peak, np.roll(peak, 1))
    gain = np.minimum(1, ceiling / np.maximum(peak, 1e-9))
    reach, done = int(.004 * SR), 1
    while done < reach:
        gain = np.minimum(gain, np.minimum(np.roll(gain, done), np.roll(gain, -done)))
        done *= 2
    kernel = np.hanning(2 * reach + 1)
    size = len(gain)
    pad = np.zeros(size)
    pad[:2 * reach + 1] = kernel / kernel.sum()
    gain = np.fft.irfft(np.fft.rfft(gain) * np.fft.rfft(np.roll(pad, -reach)), size)
    return x * gain


def room(length=1.1, damp=3200, seed=3):
    r = np.random.default_rng(seed)
    t = clock(length)
    ir = r.standard_normal((2, len(t))) * np.exp(-6.2 * t / length)
    ir = filt(ir, 260, damp)
    ir[:, :int(.012 * SR)] = 0
    return ir / np.sqrt(np.sum(ir ** 2, 1, keepdims=True))


def echo(x, ir):
    n = x.shape[-1]
    size = max(n, ir.shape[-1])
    return np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[..., :n]


def smooth(n):
    """The nearest length that transforms quickly: a few samples off, never enough to hear."""
    for off in range(20000):
        for m in (round(n) + off, round(n) - off):
            rest = m
            for p in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47):
                while rest % p == 0:
                    rest //= p
            if rest == 1:
                return m


class Song:
    """A piece on a grid of beats. Without a tail, whatever rings past the end wraps to the start and the loop has no seam."""

    def __init__(self, bpm, beats, swing=.5, grid=1., tail=0., seed=1):
        self.b, self.swing, self.grid, self.loop = 60 / bpm, swing, grid, not tail
        self.n = smooth((beats * self.b + tail) * SR)
        if self.loop:
            self.b = self.n / SR / beats
        self.bus, self.r = {}, np.random.default_rng(seed)

    def when(self, beat):
        whole, part = divmod(beat / self.grid, 1)
        part = part * 2 * self.swing if part < .5 else self.swing + (part - .5) * 2 * (1 - self.swing)
        return (whole + part) * self.grid * self.b

    def add(self, bus, sound, beat, vel=1., pan=0., loose=.004):
        track = self.bus.setdefault(bus, np.zeros((2, self.n)))
        at = int((self.when(beat) + self.r.uniform(-loose, loose)) * SR)
        vel *= self.r.uniform(.92, 1.06)
        a = (pan + 1) * np.pi / 4
        for side, g in enumerate((np.cos(a), np.sin(a))):
            s = sound * g * vel * 1.414
            if self.loop:
                np.add.at(track[side], (at + np.arange(len(s))) % self.n, s)
            else:
                i = max(0, at)
                s = s[:self.n - i]
                track[side, i:i + len(s)] += s

    def line(self, bus, inst, text, start=0., vel=1., pan=0., shift=0, hold=.92, ring=None):
        """Notes in a row: "e5 .5, r 1, g5 .5!" - r rests, ! accents."""
        beat = start
        for token in text.replace("|", ",").split(","):
            if not token.strip():
                continue
            name, size = token.split()
            loud = 1.25 if size.endswith("!") else 1.
            size = float(size.rstrip("!"))
            if name != "r":
                long = ring or max(.09, (self.when(beat + size) - self.when(beat)) * hold)
                self.add(bus, inst(midi(name) + shift, long), beat, vel * loud, pan)
            beat += size
        return beat

    def chord(self, bus, inst, notes, beat, length, vel=1., pan=0., strum=0., wide=0.):
        for i, n in enumerate(notes):
            side = pan + wide * (2 * i / max(1, len(notes) - 1) - 1)
            self.add(bus, inst(n, length), beat + i * strum, vel, side, .002)

    def hits(self, bus, sound, pattern, bar, vel=1., pan=0., step=.25):
        """One bar of drums: X loud, x normal, o ghost."""
        for i, c in enumerate(pattern.replace(" ", "")):
            if c in "Xxo":
                self.add(bus, sound(), bar * 4 + i * step, vel * {"X": 1.2, "x": .85, "o": .32}[c], pan, .003)

    def mix(self, desk, target=-15., ceiling=.8, delay=None, wide=False):
        """desk: bus -> (loudness, reverb, cut below, cut above). Balances by measured loudness, then masters."""
        total, wet = np.zeros((2, self.n)), np.zeros((2, self.n))
        for name, track in self.bus.items():
            level, send, low, high = desk[name]
            x = filt(track, low, high, self.loop)
            x *= 10 ** ((level - lufs(x)) / 20)
            if delay and name in delay:
                beats, back = delay[name]
                gap, tap = int(beats * self.b * SR), filt(x, 400, 2600, self.loop).mean(0)
                for i in range(1, 4):
                    r = np.roll(tap, gap * i) * back ** i
                    if not self.loop:
                        r[:gap * i] = 0
                    x[i % 2] += r
                    x[1 - i % 2] += r * .3
            total += x
            wet += x * send
        total += echo(filt(wet, 180, None, self.loop), room())
        # The games keep one channel, as phones play it; films get both.
        return master(total if wide else total.mean(0, keepdims=True), target, ceiling, self.loop)


def master(x, target, ceiling, loop=True):
    x = filt(x, 38, None, loop)
    x *= 10 ** ((-16 - lufs(x)) / 20)
    # Gentle glue: loud bars come down by a few decibels, then a soft curve rounds the peaks.
    level = np.sqrt(np.maximum(blur(np.mean(x ** 2, 0), .03, loop), 1e-9))
    x *= np.minimum(1, (level / .16) ** -.35)
    x = np.tanh(x * 1.25) / 1.25
    for _ in range(4):
        x *= 10 ** ((target - lufs(x)) / 20)
        x = limit(x, ceiling)
    return x


def resample(x, rate):
    """Cuts or pads the spectrum, so a loop stays a loop."""
    x = np.atleast_2d(x)
    n, m = x.shape[-1], int(round(x.shape[-1] * rate / SR))
    return x if n == m else np.fft.irfft(np.fft.rfft(x)[:, :m // 2 + 1], m) * m / n


def write(path, x, rate):
    x = resample(x, rate)
    with wave.open(path, "wb") as f:
        f.setnchannels(len(x))
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes((np.clip(x, -1, 1).T * 32767).round().astype("<i2").tobytes())


def layer(*parts):
    """One effect from (start, sound, gain) parts."""
    out = np.zeros(int(max(at + len(s) / SR for at, s, _ in parts) * SR) + 2)
    for at, s, gain in parts:
        i = int(at * SR)
        out[i:i + len(s)] += s * gain
    return out


def polish(x, peak, wet=.0, soft=8500, drive=1.3, tail=.35):
    """Rounds an effect off: warmth, a small room, no piercing top. Two channels only when there is a room to hear."""
    x = np.tanh(x / np.max(np.abs(x)) * drive)
    if wet:
        x = np.pad(x, (0, int(tail * SR)))
        x = np.vstack([x, x]) + wet * echo(np.vstack([x, x]), room(max(.3, tail * 1.6), 4200, 9))
    x = filt(np.atleast_2d(x), 45, soft)
    release = min(x.shape[-1] // 3, int(.2 * SR)) if wet else int(.012 * SR)
    x[:, -release:] *= np.cos(np.linspace(0, np.pi / 2, release)) ** 2
    return x / np.max(np.abs(up(x, 4))) * peak


def effect(folder, name, x):
    path = os.path.join(folder, name + ".wav")
    write(path, x, SR)
    # Bit-exact flags keep the encoder's name out of the file.
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-map_metadata", "-1", "-fflags", "+bitexact", "-flags:a", "+bitexact",
                    "-c:a", "aac", "-b:a", "96k" if len(x) > 1 else "72k", path[:-4] + ".m4a"], check=True)
    os.remove(path)
