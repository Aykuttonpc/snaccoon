"""Music and effects of the game; everything is synthesized here, no outside recordings.
Usage: python3 scripts/sounds.py"""
import os
import subprocess
import wave

import numpy as np

RATE = 32000
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "sounds")
rng = np.random.default_rng(7)


def note(n):
    return 440 * 2 ** ((n - 69) / 12)


def fade(n, attack, release):
    env = np.ones(n)
    a, r = max(1, int(attack * RATE)), max(1, int(release * RATE))
    env[:a] = np.linspace(0, 1, a)
    env[-r:] *= np.linspace(1, 0, r)
    return env


def pluck(freq, length, bright=0.5):
    size = int(RATE / freq)
    ring = rng.uniform(-1, 1, size)
    ring = bright * ring + (1 - bright) * np.convolve(ring, np.ones(5) / 5, "same")
    out = np.empty(int(length * RATE))
    for start in range(0, len(out), size):
        chunk = ring[: len(out) - start]
        out[start:start + size] = chunk
        ring = 0.994 * 0.5 * (ring + np.roll(ring, 1))
    return out * fade(len(out), 0.002, 0.05)


def tone(freq, length, decay=6.0, shape=(1, 0.3, 0.1)):
    t = np.arange(int(length * RATE)) / RATE
    return sum(v * np.sin(2 * np.pi * freq * (i + 1) * t) for i, v in enumerate(shape)) * np.exp(-decay * t) * fade(len(t), 0.004, 0.02)


def noise(length, decay, smooth=1):
    n = rng.uniform(-1, 1, int(length * RATE))
    if smooth > 1:
        n = np.convolve(n, np.ones(smooth) / smooth, "same") * smooth ** 0.5
    return n * np.exp(-decay * np.arange(len(n)) / RATE) * fade(len(n), 0.002, 0.02)


def slide(points, length, shape=(1,)):
    """A voice gliding through (time, pitch) points."""
    t = np.arange(int(length * RATE)) / RATE
    f = np.interp(t, [p[0] for p in points], [p[1] for p in points])
    phase = 2 * np.pi * np.cumsum(f) / RATE
    return sum(v * np.sin(phase * (i + 1)) for i, v in enumerate(shape)) * fade(len(t), 0.02, 0.06)


def put(track, sound, at, gain=1.0):
    """Tails wrap to the start, so the loop has no seam."""
    i = (int(at * RATE) + np.arange(len(sound))) % len(track)
    np.add.at(track, i, sound * gain)


def join(*parts):
    track = np.zeros(int(max(a + len(s) / RATE for a, s, _ in parts) * RATE) + 1)
    for at, s, gain in parts:
        i = int(at * RATE)
        track[i:i + len(s)] += s * gain
    return track


def save(name, track, peak):
    track = track / np.max(np.abs(track)) * peak
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes((track * 32767).astype("<i2").tobytes())


def midnight():
    """Sneaking turned into a party: a walking bass, a clap on two and four, a bell tune that keeps climbing."""
    b = 60 / 138
    track = np.zeros(int(round(16 * 4 * b * RATE)))
    roots = [45, 45, 41, 43, 45, 45, 41, 40, 41, 43, 45, 48, 41, 43, 40, 40]
    major = {41, 43, 48, 40}
    tune = [[(0, 69), (.5, 72), (1, 76), (1.5, 72), (2.5, 74), (3, 76)], [(0, 81), (1, 79), (1.5, 76), (3, 72)],
            [(0, 77), (.5, 76), (1, 72), (2, 69), (2.5, 72), (3, 77)], [(0, 79), (.5, 77), (1, 74), (2, 71), (3, 74), (3.5, 79)]]
    for bar, root in enumerate(roots):
        at = bar * 4 * b
        for i, up in enumerate((0, 12, 0, 7, 0, 12, 10, 7)):
            put(track, slide([(0, note(root + up - 12)), (.2, note(root + up - 12))], .19, (1, .5, .33, .2)), at + i * .5 * b, .55)
        for beat in (.5, 1.5, 2.5, 3.25):
            for n in (0, 4 if root in major else 3, 7, 10):
                put(track, pluck(note(root + 12 + n), .12, .6), at + beat * b, .2)
        for beat in range(4):
            put(track, slide([(0, 150), (.09, 48)], .14), at + beat * b, .9)
            put(track, noise(.03, 160), at + (beat + .5) * b, .2)
            if beat % 2:
                put(track, noise(.12, 34, 2), at + beat * b, .4)
        for beat, n in tune[bar % 4]:
            put(track, tone(note(n + (12 if bar >= 12 and bar % 2 else 0)), .3, 10, (1, .1, .4, .1)), at + beat * b, .3)
    return track


def crunch(freq, length=.16):
    """One bite: a short pop with a clear pitch, so a long chain climbs like a tune."""
    pop = slide([(0, freq * 1.9), (.018, freq), (length, freq)], length, (1, .35, .12))
    return join((0, pop * np.exp(-19 * np.arange(len(pop)) / RATE), 1), (0, noise(.05, 90, 2), .45))


LADDER = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 88]


def main():
    os.makedirs(OUT, exist_ok=True)
    save("music", midnight(), .5)
    for i, n in enumerate(LADDER):
        save(f"pop{i + 1}", crunch(note(n)), .6)
    save("boom", join((0, slide([(0, 170), (.25, 45)], .3, (1, .4)), 1), (0, noise(.35, 12, 6), .9)), .8)
    save("zap", join((0, noise(.16, 22), .6), (0, slide([(0, 1800), (.05, 500), (.09, 1500), (.16, 240)], .17, (1, .6, .4)), .5)), .5)
    save("split", slide([(0, 330), (.07, 620), (.1, 500), (.19, 990)], .2, (1, .3)), .5)
    save("boing", (lambda s: s * (1 + .4 * np.sin(np.arange(len(s)) / RATE * 2 * np.pi * 28)))(slide([(0, 170), (.12, 520), (.4, 330)], .42, (1, .4, .2))), .6)
    save("drop", slide([(0, 900), (.3, 240)], .32, (1, .25)), .4)
    save("goal", join(*[(i * .07, tone(note(n), .5, 6, (1, .4, .25)), 1) for i, n in enumerate((69, 73, 76, 81, 85, 88))], (.42, tone(note(93), .9, 4, (1, .3)), .9), (0, noise(.9, 5, 8), .35)), .65)
    save("sweep", join((0, slide([(0, 200), (.5, 1600)], .52, (1, .4, .2)), .5), (.45, noise(1, 4, 6), .8), *[(.45 + i * .06, tone(note(n), .5, 6, (1, .4)), .8) for i, n in enumerate((72, 76, 79, 84, 88, 91, 96))]), .75)
    save("total", join((0, tone(70, .5, 8, (1, .6)), 1), (0, noise(.25, 18, 4), .7), (.03, tone(note(81), .5, 7, (1, .5, .3)), .5)), .7)
    save("pick", join((0, tone(note(76), .2, 14, (1, .3)), 1), (.07, tone(note(83), .35, 9, (1, .3)), 1)), .5)
    save("lose", join(*[(i * .19, slide([(0, note(n)), (.18, note(n - 1))], .24, (1, .5, .35)), 1) for i, n in enumerate((64, 62, 60, 55))]), .5)
    save("tick", tone(1100, .04, 80, (1, .2)), .3)
    # AAC adds silence at the seams, so the loop stays as WAV and only effects are packed.
    for name in os.listdir(OUT):
        if name.endswith(".wav") and name != "music.wav":
            src = os.path.join(OUT, name)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-b:a", "96k", src[:-4] + ".m4a"], check=True)
            os.remove(src)


if __name__ == "__main__":
    main()
