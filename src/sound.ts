import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { AppState } from 'react-native';
import boing from '../assets/sounds/boing.m4a';
import boom from '../assets/sounds/boom.m4a';
import drop from '../assets/sounds/drop.m4a';
import goal from '../assets/sounds/goal.m4a';
import lose from '../assets/sounds/lose.m4a';
import pick from '../assets/sounds/pick.m4a';
import split from '../assets/sounds/split.m4a';
import sweep from '../assets/sounds/sweep.m4a';
import tick from '../assets/sounds/tick.m4a';
import total from '../assets/sounds/total.m4a';
import zap from '../assets/sounds/zap.m4a';
import music from '../assets/sounds/music.wav';
import pop1 from '../assets/sounds/pop1.m4a';
import pop2 from '../assets/sounds/pop2.m4a';
import pop3 from '../assets/sounds/pop3.m4a';
import pop4 from '../assets/sounds/pop4.m4a';
import pop5 from '../assets/sounds/pop5.m4a';
import pop6 from '../assets/sounds/pop6.m4a';
import pop7 from '../assets/sounds/pop7.m4a';
import pop8 from '../assets/sounds/pop8.m4a';
import pop9 from '../assets/sounds/pop9.m4a';
import pop10 from '../assets/sounds/pop10.m4a';
import pop11 from '../assets/sounds/pop11.m4a';
import pop12 from '../assets/sounds/pop12.m4a';

// Sounds that follow each other quickly take turns between copies, so one doesn't cut the other off.
const EFFECTS = { boing: [boing, boing], boom: [boom, boom, boom], drop: [drop], goal: [goal], lose: [lose], pick: [pick], split: [split, split], sweep: [sweep], tick: [tick], total: [total], zap: [zap, zap] };
const POPS = [pop1, pop2, pop3, pop4, pop5, pop6, pop7, pop8, pop9, pop10, pop11, pop12];
export type Effect = keyof typeof EFFECTS;
const GAP: Partial<Record<Effect, number>> = { boom: 90, split: 90, zap: 120, boing: 90 };

const players: Partial<Record<Effect, AudioPlayer[]>> = {};
const turn: Partial<Record<Effect, number>> = {}, last: Partial<Record<Effect, number>> = {};
let pops: AudioPlayer[] = [], popped = 0;
let tune: AudioPlayer | null = null;
let on = true, started = false;

/** A phone that refuses to play a sound must not stop the game. */
const quietly = (run: () => void) => { try { run(); } catch {} };

export function startSound() {
  // Most iPhones stay on silent, so the game's own switch decides; the player's own music keeps running.
  setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false })
    .catch(() => {})
    .then(() => {
      started = true;
      quietly(() => { for (const [name, list] of Object.entries(EFFECTS)) players[name as Effect] = list.map((s) => createAudioPlayer(s)); });
      quietly(() => { pops = POPS.map((s) => createAudioPlayer(s)); });
      refresh();
    });
}

export function play(name: Effect, volume = 1) {
  const now = Date.now(), list = players[name];
  if (!on || !started || !list || now - (last[name] ?? 0) < (GAP[name] ?? 0)) return;
  last[name] = now;
  const p = list[(turn[name] = ((turn[name] ?? -1) + 1) % list.length)];
  start(p, volume);
}

/** The longer the chain, the higher the note; at the top the last five take turns. */
export function playPop(chain: number) {
  const now = Date.now();
  if (!on || !started || !pops.length || now - popped < 45) return;
  popped = now;
  const step = Math.floor((chain - 1) / 2);
  start(pops[step < pops.length ? step : pops.length - 5 + (step % 5)], 0.6);
}

function start(p: AudioPlayer, volume: number) {
  quietly(() => {
    p.volume = volume;
    if (!p.currentTime) { p.play(); return; }
    // Rewinding is asynchronous; playing before it lands leaves a finished effect silent.
    p.seekTo(0).then(() => { if (on) p.play(); }).catch(() => {});
  });
}

function refresh(active = AppState.currentState !== 'background') {
  if (!started) return;
  quietly(() => {
    if (!on || !active) { tune?.pause(); return; }
    tune ??= createAudioPlayer(music);
    tune.loop = true;
    tune.volume = 0.22;
    tune.play();
  });
}

export function setSound(value: boolean) { on = value; refresh(); }

AppState.addEventListener('change', (state) => refresh(state === 'active'));
