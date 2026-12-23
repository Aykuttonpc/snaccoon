"""Music and effects of the game; everything is synthesized here, no outside recordings.
Usage: python3 scripts/sounds.py [music|effects]"""
import os
import sys

import numpy as np

import studio as S
from studio import SR, Song, clock, edges, effect, glide, hiss, hz, layer, polish, voice

RATE = 32000
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "sounds")


def notes(inst, *list_):
    """(start, note, length, gain) turned into parts of an effect."""
    return [(at, inst(n, long), g) for at, n, long, g in list_]


def slide(points, length, shape=(1,), decay=0.):
    """A voice gliding through (time, pitch) points."""
    return edges(voice(glide(points, length), shape) * np.exp(-decay * clock(length)), .008, .05)


def shake(x, rate, depth=.4):
    return x * (1 + depth * np.sin(S.TAU * rate * np.arange(len(x)) / SR))


def bell(n, length=.5):
    """The tune's bell: a struck bar with a little electric piano for body."""
    return S.glock(n, length) + .6 * S.keys(n, length) + .5 * S.marimba(n, length)


def midnight():
    """Sneaking turned into a party: a walking bass, a clap on two and four, a bell tune that keeps climbing."""
    s = Song(138, 64)
    roots = [45, 45, 41, 43, 45, 45, 41, 40, 41, 43, 45, 48, 41, 43, 40, 40]
    major = {41, 43, 48, 40}
    tune = [[(0, 69), (.5, 72), (1, 76), (1.5, 72), (2.5, 74), (3, 76)], [(0, 81), (1, 79), (1.5, 76), (3, 72)],
            [(0, 77), (.5, 76), (1, 72), (2, 69), (2.5, 72), (3, 77)], [(0, 79), (.5, 77), (1, 74), (2, 71), (3, 74), (3.5, 79)]]
    for bar, root in enumerate(roots):
        at = bar * 4
        for i, up in enumerate((0, 12, 0, 7, 0, 12, 10, 7)):
            s.add("bass", S.finger(root + up - 12, .2), at + i * .5, 1 if i % 2 == 0 else .85)
        chord = [root + 12 + n for n in (0, 4 if root in major else 3, 7, 10)]
        for beat in (.5, 1.5, 2.5, 3.25):
            s.chord("chords", S.clav, chord, at + beat, .11, 1, .3, .006, .2)
            s.chord("chords", S.uke, chord, at + beat, .16, .7, -.3, .008, .2)
        s.chord("pad", S.reed, chord, at, 3.8 * s.b, 1, 0, 0, .7)
        for beat in range(4):
            s.add("drums", S.kick(), at + beat, 1)
            s.add("tops", S.openhat(.13) if beat == 3 else S.hat(), at + beat + .5, .9, .3)
            s.add("tops", S.shaker(), at + beat, .5, -.35)
            s.add("tops", S.shaker(), at + beat + .25, .3, -.35)
            if beat % 2:
                s.add("claps", S.clap(), at + beat, 1, .05)
                s.add("claps", S.snare(.16), at + beat, .5)
        if bar % 4 == 3:
            for i, v in enumerate((.3, .45, .6)):
                s.add("claps", S.snare(.14), at + 3.25 + i * .25, v)
        if bar % 8 == 0:
            s.add("tops", S.crash(), at, .7, -.3)
        for beat, n in tune[bar % 4]:
            n += 12 if bar >= 12 and bar % 2 else 0
            s.add("lead", bell(n), at + beat, 1, -.1)
            if bar >= 8:
                s.add("double", S.pizz(n - 12, .4), at + beat, 1, .35)
    return s.mix({"drums": (-19.5, .03, 45, 7000), "claps": (-24, .12, 250, 7000), "tops": (-28, .1, 600, 9500), "bass": (-19.5, .02, 48, 3000),
                  "chords": (-26, .15, 250, 4800), "pad": (-32, .35, 250, 2000), "lead": (-19, .22, 250, 7000), "double": (-26, .2, 200, 5000)},
                 -16, delay={"lead": (.75, .13)})


def crunch(freq, length=.16):
    """One bite: a short pop with a clear pitch, so a long chain climbs like a tune."""
    pop = slide([(0, freq * 1.9), (.018, freq), (length, freq)], length, (1, .3, .1), 19)
    return layer((0, pop, 1), (0, hiss(.05, 1200, 5000, 80), .45), (.028, hiss(.03, 900, 3500, 120), .25), (0, S.kick(.08, 90, 90), .3))


LADDER = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 88]


def sounds():
    out = {f"pop{i + 1}": polish(crunch(hz(n)), .6, 0, 8000 - 150 * i) for i, n in enumerate(LADDER)}
    goal = (69, 73, 76, 81, 85, 88)
    rise = (72, 76, 79, 84, 88, 91, 96)
    return out | {
        "boom": polish(layer((0, slide([(0, 170), (.25, 45)], .4, (1, .4, .15), 5), 1), (0, S.kick(.3), .8), (0, hiss(.4, 120, 2600, 11), .9), (.05, hiss(.3, 900, 4500, 16), .25)), .8, .12, 6500),
        "zap": polish(layer((0, hiss(.16, 1200, 6000, 20), .5), (0, slide([(0, 1800), (.05, 500), (.09, 1500), (.16, 240)], .17, (1, .5, .25)), .5)), .5, 0, 6500),
        "split": polish(slide([(0, 330), (.07, 620), (.1, 500), (.19, 990)], .2, (1, .3, .08)), .5),
        "boing": polish(shake(slide([(0, 170), (.12, 520), (.4, 330)], .42, (1, .45, .25, .1), 2.5), 28), .6),
        "drop": polish(slide([(0, 900), (.3, 240)], .32, (1, .25, .06), 2), .4),
        "goal": polish(layer(*notes(S.glock, *[(i * .07, n, .8, .6) for i, n in enumerate(goal)], (.42, 93, 1.1, .5)),
                             *notes(S.marimba, *[(i * .07, n, .4, 1) for i, n in enumerate(goal)]),
                             *notes(S.horn, *[(.42, n - 12, .75, .3) for n in (69, 73, 76, 81)]),
                             (.42, S.finger(45, .8), .9), (.42, S.kick(), 1.1), (.42, S.clap(), .4), (.42, S.crash(1.1), .3)), .68, .2, 7500),
        "sweep": polish(layer((0, slide([(0, 200), (.5, 1600)], .52, (1, .4, .2)), .3), (0, hiss(.5, 500, 4000, 0) * np.linspace(0, 1, len(clock(.5))) ** 2, .4),
                              (.45, S.kick(.4, 42, 120), 1.3), (.45, S.crash(1.3), .5), (.45, S.finger(48, .9), .8),
                              *notes(S.glock, *[(.45 + i * .06, n, .8, .5) for i, n in enumerate(rise)]), *notes(S.marimba, *[(.45 + i * .06, n, .4, .8) for i, n in enumerate(rise)]),
                              *notes(S.horn, *[(.45, n, .8, .25) for n in (60, 64, 67, 72)])), .75, .2, 7500),
        "total": polish(layer((0, S.kick(.45, 50, 90), 1.4), (0, hiss(.3, 150, 2200, 16), .6), *notes(S.glock, (.03, 81, .7, .5)), *notes(S.marimba, (.03, 81, .4, .6)), *notes(S.finger, (0, 45, .5, .7))), .7, .16),
        "pick": polish(layer(*notes(S.marimba, (0, 76, .3, 1), (.07, 83, .4, 1)), *notes(S.glock, (.07, 83, .5, .35))), .5, .14),
        "lose": polish(layer(*[(i * .19, blow, 1) for i, blow in enumerate(slide([(0, hz(n)), (.18, hz(n - 1))], .24, (1, .55, .35, .15)) for n in (64, 62, 60, 55))],
                             *notes(S.pizz, *[(i * .19, n - 12, .35, .8) for i, n in enumerate((64, 62, 60, 55))])), .5, .14, 4500),
        "tick": polish(layer((0, S.block(85, .05), 1), (0, hiss(.02, 1500, 4000, 180), .3)), .3),
    }


def main(what):
    os.makedirs(OUT, exist_ok=True)
    if what != "effects":
        # AAC adds silence at the seams, so the loop stays as WAV and only effects are packed.
        S.write(os.path.join(OUT, "music.wav"), midnight(), RATE)
    if what != "music":
        for name, x in sounds().items():
            effect(OUT, name, x)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "all")
