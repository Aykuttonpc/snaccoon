import AsyncStorage from '@react-native-async-storage/async-storage';
import { Bungee_400Regular } from '@expo-google-fonts/bungee/400Regular';
import { Canvas, useFrame } from '@react-three/fiber';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, AppState, Easing, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SHOP_H, SaleBox, ShopSheet, type Sale } from './src/Shop';
import { AskNudge, Book, DailyCard, DailyResult, MixReveal, TaskRow, Toast, Todo } from './src/Extras';
import { dayOf, giftOf, medalOf, shareText, specialOf, visit } from './src/daily';
import { SHAPES, STEP, bankOf, newDrop, seeded, stepDrop, stock, type Drop, type Happening, type Snack } from './src/drop';
import { LAST, again, bank, coinsOf, goalOf, grow, newRun, short, wantOf, type After, type Run } from './src/night';
import { drew, due, newPace, shouldWait } from './src/pace';
import { Badges, Count as Waiting, Near } from './src/Badges';
import { nearOf, readyIn, rowsOf, takeBadge } from './src/badges';
import { plan } from './src/nudge';
import { MIXES, POWERS, TOP, infoOf, offer, openPowers, type Mix, type Power, type PowerInfo } from './src/powers';
import type { Suit } from './src/raccoon';
import { addUp, ALL, buy, give, newSave, owns, readSave, type Costume, type Save } from './src/save';
import { untried, costumeOf, grant, skuOf } from './src/store';
import { useTill } from './src/useTill';
import { brag, More } from './src/More';
import { goodMoment } from './src/review';
import { Offer } from './src/Offer';
import { freeTry } from './src/deal';
import { play, playPop, setSound, startSound } from './src/sound';
import { askNudges, setNudges } from './src/remind';
import { newTally, note, payOf, progress, sayOf, type Tally } from './src/tasks';
import { Btn, Coin, CoonFace, Flame, HOT, INK, NATIVE, Outlined, Pops, PowerPicture, SUN, Speaker, font, type PopsRef } from './src/ui';
import { makeWorld, type World } from './src/world';

const WEB_FONTS: Record<string, number> = Platform.OS === 'web' ? { Bungee_400Regular } : {};
const SAVE_KEY = 'save', SOUND_KEY = 'sound';
const buzzed = { at: 0 };
const buzz = (kind: 'light' | 'heavy' | 'good' | 'bad') => {
  const now = Date.now();
  if (Platform.OS === 'web' || ((kind === 'light' || kind === 'heavy') && now - buzzed.at < 55)) return;
  buzzed.at = now;
  const run = kind === 'good' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : kind === 'bad' ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
    : Haptics.impactAsync(kind === 'light' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Heavy);
  run.catch(() => {});
};

const SHOUTS: Record<number, string> = { 10: 'NICE!', 20: 'YUM!', 40: 'FEAST!', 80: 'RACCOON RIOT!', 150: 'SNACKPOCALYPSE!' };
const POP_COLORS = ['#FFFFFF', '#FFE14D', '#FF9A3D', '#FF6FB5', '#7DF9FF'];

type Phase = 'home' | 'aim' | 'drop' | 'count' | 'night' | 'pick' | 'mix' | 'over' | 'won';
type Hud = { points: number; mult: number; coons: number; sum: number; chain: number };
type Total = { points: number; mult: number; sum: number };
type End = { won: boolean; short: number; total: number; best: boolean; coins: number; fresh: PowerInfo | null; more: boolean; day: number | null; streak: number };
type Game = { phase: Phase; run: Run; snacks: Snack[]; drop: Drop | null; aim: number; owed: number; cheer: number; hit: boolean; hud: number; wait: number; then: (() => void) | null; paid: number; pop: { n: number; x: number; y: number; chain: number; at: number }; tally: Tally };
const NO_HUD: Hud = { points: 0, mult: 1, coons: 0, sum: 0, chain: 0 };
const fresh = () => stock(Math.floor(Math.random() * SHAPES), Math.random);
/** On a daily machine every bit of luck comes from the date and the drop, so everybody gets the same one. */
const luckOf = (r: Run) => (r.day === null ? Math.random : seeded(r.day * 10 + r.drops + 1));
const twistOf = (r: Run) => (r.day === null ? undefined : specialOf(r.day));
const newGame = (): Game => ({ phase: 'home', run: newRun(), snacks: fresh(), drop: null, aim: 0, owed: 0, cheer: 0, hit: false, hud: 0, wait: 0, then: null, paid: 0, pop: { n: 0, x: 0, y: 0, chain: 0, at: 0 }, tally: newTally() });

export default function App() {
  useFonts(WEB_FONTS);
  return <SafeAreaProvider><StatusBar style="light" /><Play /></SafeAreaProvider>;
}

function Loop({ world, onFrame }: { world: World; onFrame: (dt: number) => void }) {
  const pace = useRef(newPace());
  useFrame(({ gl, scene }, dt) => {
    onFrame(Math.min(dt, 0.1));
    const began = performance.now(), p = pace.current;
    if (!due(p, began)) return;
    const wait = shouldWait(p);
    gl.render(scene, world.camera);
    if (wait) {
      const context = gl.getContext();
      context.finish();
      context.getError();
    }
    const now = performance.now();
    drew(p, now, wait ? now - began : null);
    // Shows up in the device log, where a slow picture and a broken one look the same.
    if (p.drawn <= 3) console.log(`picture ${p.drawn}: ${Math.round(now - began)} ms`);
  }, 1);
  return <primitive object={world.root} />;
}

function Play() {
  const { width, height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const world = useMemo(makeWorld, []);
  const g = useRef<Game>(null as unknown as Game);
  g.current ??= newGame();
  const pops = useRef<PopsRef>(null);
  const [phase, setPhase] = useState<Phase>('home');
  const [run, setRun] = useState<Run>(g.current.run);
  const [hud, setHud] = useState<Hud>(NO_HUD);
  const [total, setTotal] = useState<Total | null>(null);
  const [cards, setCards] = useState<Power[]>([]);
  const [end, setEnd] = useState<End | null>(null);
  const [shout, setShout] = useState<{ text: string; id: number } | null>(null);
  const [save, setSave] = useState<Save>(newSave);
  const [sound, setSoundOn] = useState(true);
  const [shop, setShop] = useState<Suit | null>(null);
  const [lent, setLent] = useState<Suit | null>(null);
  const [book, setBook] = useState(false);
  const [sale, setSale] = useState<Sale | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [mixes, setMixes] = useState<{ id: Mix; fresh: boolean }[]>([]);
  const [picked, setPicked] = useState<Power>('split');
  const [todo, setTodo] = useState(false);
  const [medals, setMedals] = useState(false);
  const [toasts, setToasts] = useState<{ text: string; pay: number; id: number }[]>([]);
  const [today, setToday] = useState(() => dayOf(new Date()));
  const purse = useRef(save);

  const keep = (s: Save) => { purse.current = s; setSave(s); AsyncStorage.setItem(SAVE_KEY, JSON.stringify(s)).catch(() => {}); };
  const remind = (s: Save) => { setNudges(s.nudge === 'on' ? plan(new Date(), dayOf(new Date()), s.streak, nearOf(s)) : []).catch(() => {}); };
  const go = (p: Phase) => { g.current.phase = p; setPhase(p); };
  const later = (sec: number, then: () => void) => { g.current.wait = sec; g.current.then = then; };
  const say = (text: string) => setShout({ text, id: Date.now() });
  const till = useTill(loaded, async (sku, asked) => {
    const s = grant(purse.current, sku), id = costumeOf(sku), worn = asked && id ? give(s, id) : s;
    if (worn !== purse.current) keep(worn);
    // keep() swallows a failed write; the receipt may only be finished once the goods are really saved.
    await AsyncStorage.setItem(SAVE_KEY, JSON.stringify(purse.current));
    if (!asked) return;
    if (id) { world.dress(id); setShop((on) => on && id); }
    setSale(null); play('goal'); buzz('good'); world.party(120);
  });
  const sell = (sku: string, name: string, usd: string, what: string) => { play('tick', 0.7); till.hush(); setSale({ sku, name, usd, what }); };

  useEffect(() => {
    startSound();
    AsyncStorage.getItem(SAVE_KEY).then((t) => { const s = readSave(t); purse.current = s; setSave(s); world.dress(s.suit); if (s.nudge === 'on') remind(s); setLoaded(true); }).catch(() => {});
    if (Platform.OS === 'web') (globalThis as Record<string, unknown>).__snack = { setEnd, go };
    AsyncStorage.getItem(SOUND_KEY).then((v) => { if (v === 'off') { setSoundOn(false); setSound(false); } }).catch(() => {});
    const back = AppState.addEventListener('change', (to) => { if (to === 'active') setToday(dayOf(new Date())); });
    return () => back.remove();
  }, []);
  useEffect(() => {
    if (!toasts.length) return;
    play('goal', 0.7); buzz('good');
    const t = setTimeout(() => setToasts((l) => l.slice(1)), 2350);
    return () => clearTimeout(t);
  }, [toasts[0]?.id]);
  useEffect(() => {
    const front = phase === 'home' || shop !== null;
    world.show(front);
    if (shop) world.fit(width / height, (inset.top + 58) / height, (SHOP_H + inset.bottom) / height, 6.8);
    else if (front) world.fit(width / height, (inset.top + 150) / height, (inset.bottom + 262) / height, 8.4);
    else world.fit(width / height, (inset.top + 92) / height, (inset.bottom + 92) / height);
  }, [phase, shop, width, height, inset.top, inset.bottom]);

  const ready = () => {
    const now = g.current;
    const r = now.run, rand = luckOf(r);
    Object.assign(now, { snacks: r.day === null ? fresh() : stock(Math.floor(rand() * SHAPES), rand, twistOf(r)), drop: null, aim: 0, owed: 0, cheer: 0, hit: false });
    setRun({ ...now.run }); setHud(NO_HUD); setTotal(null); setShout(null);
    world.light(now.run.night);
    world.aim(now.snacks, r.levels, 0, twistOf(r));
    go('aim');
  };
  const start = (day: number | null = null, suit: Suit | null = null) => {
    if (suit) keep({ ...purse.current, tried: [...purse.current.tried, suit] });
    setLent(suit); world.dress(suit ?? purse.current.suit);
    play('pick'); setBook(false); setTodo(false); setMedals(false);
    g.current.run = newRun(day, day === null ? {} : specialOf(day).levels); g.current.paid = 0; setEnd(null); ready();
  };
  const launch = () => {
    const now = g.current;
    if (now.phase !== 'aim') return;
    now.drop = newDrop(now.snacks, now.run.levels, now.aim, Math.floor(luckOf(now.run)() * 1e9), twistOf(now.run));
    now.tally = newTally();
    world.aim(now.snacks, now.run.levels, null);
    play('drop'); buzz('heavy');
    go('drop');
  };
  const point = (e: GestureResponderEvent) => {
    const now = g.current;
    if (now.phase !== 'aim') return;
    now.aim = world.angleTo(e.nativeEvent.pageX / width, e.nativeEvent.pageY / height);
    world.aim(now.snacks, now.run.levels, now.aim, twistOf(now.run));
  };
  const deal = () => {
    const list = offer(g.current.run.levels, g.current.run.day === null ? purse.current.runs : 99, luckOf(g.current.run));
    if (!list.length) { ready(); return; }
    setCards(list); setTotal(null); setRun({ ...g.current.run }); go('pick');
  };
  const count = (t: Tally) => {
    const s = purse.current, p = progress(s.tasks, s.nextTask, t);
    keep({ ...s, tasks: p.open, nextTask: p.next, totals: addUp(s.totals, t), coins: s.coins + p.done.reduce((n, k) => n + payOf(k), 0) });
    if (p.done.length) setToasts((l) => [...l, ...p.done.map((k) => ({ text: sayOf(k), pay: payOf(k), id: Date.now() + k }))]);
  };
  const claimIt = (id: string) => {
    const got = takeBadge(purse.current, id);
    if (!got) return;
    keep(got.save); setToasts((l) => [...l, { text: `${got.row.name} badge`, pay: got.row.pay, id: Date.now() }]); play('goal'); buzz('good');
  };
  const choose = (p: Power) => {
    const made = grow(g.current.run, p);
    play('pick'); buzz('good');
    if (!made.length) { ready(); return; }
    const s = purse.current;
    setMixes(made.map((id) => ({ id, fresh: !s.found.includes(id) })));
    keep({ ...s, found: MIXES.map((m) => m.id).filter((id) => s.found.includes(id) || made.includes(id)) });
    count({ ...newTally(), mixes: made.length });
    setTimeout(() => { play('sweep'); buzz('heavy'); }, 480);
    go('mix');
  };
  const nextMix = () => { play('pick'); if (mixes.length > 1) setMixes(mixes.slice(1)); else ready(); };

  /** Coins and records are settled whenever a run stops; one more drop only adds the difference. */
  const finish = (won: boolean) => {
    const now = g.current, r = now.run, s = purse.current, first = !r.helped, earned = coinsOf(r) - now.paid, day = dayOf(new Date()), streak = visit(s.streak, day), runs = s.runs + (first ? 1 : 0);
    const gift = streak.last !== s.streak.last || !s.streak.days ? giftOf(streak.days) : 0, coins = earned + gift;
    now.paid += earned;
    const opened = openPowers(runs).length > openPowers(s.runs).length ? openPowers(runs).at(-1)! : null;
    setEnd({ won, short: Math.max(0, goalOf(r.night) - r.got), total: r.total, best: r.day === null && r.total > s.best, coins, fresh: opened, day: r.day, streak: gift ? streak.days : 0, more: r.day === null && !won && !r.helped && r.got >= goalOf(r.night) * 0.25 });
    const saved = { ...s, streak, daily: r.day === null ? s.daily : { day: r.day, drops: r.scores }, runs, coins: s.coins + coins, best: Math.max(s.best, r.day === null ? r.total : 0), night: Math.max(s.night, r.night) };
    keep(saved); setToday(day);
    if (saved.nudge === 'on') remind(saved);
    setRun({ ...r }); setTotal(null);
    if (r.day !== null) { play('goal'); buzz('good'); world.party(200); } else if (!won) { play('lose'); buzz('bad'); }
    go('over');
    if (won || (r.day === null && r.total > s.best && s.best > 0)) goodMoment(() => now.phase === 'over' && now.run === r);
  };
  const settled = (after: After) => {
    const now = g.current;
    count({ ...now.tally, drops: 1, nights: after === 'cleared' || after === 'won' ? 1 : 0, daily: after === 'lost' && now.run.day !== null ? 1 : 0 });
    setRun({ ...g.current.run });
    if (after === 'next') deal();
    else if (after === 'lost') finish(false);
    else {
      setTotal(null); play('goal'); buzz('good'); world.party(220); world.light(g.current.run.night);
      if (after === 'won') go('won');
      else { go('night'); later(1.5, deal); }
    }
  };

  const tell = (e: Happening) => {
    const p = g.current.pop;
    world.happen(e);
    if (e.is === 'pop') {
      p.n += e.worth; p.x = e.x; p.y = e.y; p.chain = e.chain;
      playPop(e.chain); buzz('light');
      if (SHOUTS[e.chain]) say(SHOUTS[e.chain]);
    } else if (e.is === 'boom') { play('boom', 0.7); buzz('heavy'); }
    else if (e.is === 'split') play('split', 0.7);
    else if (e.is === 'zap') play('zap', 0.7);
    else if (e.is === 'can') { play('boing'); buzz('heavy'); }
    else if (e.is === 'button' || e.is === 'floor') play('boing', 0.6);
    else if (e.is === 'gold') play('tick', 0.7);
    else if (e.is === 'sweep') { play('sweep'); buzz('good'); say('CLEAN SWEEP!'); }
  };

  const frame = (dt: number) => {
    const now = g.current, d = now.drop;
    let slow = 1, tense = false;
    if (now.phase === 'drop' && d) {
      const r = now.run, goal = wantOf(r), last = d.coons.length === 1 ? d.coons[0] : null, sum = r.got + bankOf(d);
      tense = r.left === 1 && !!last && sum < goal && sum >= goal * 0.7 && last.y < 6;
      if (now.cheer > 0) { now.cheer -= dt; slow = 0.35; } else if (tense) slow = 0.4;
      world.zoom(tense, last?.x, last?.y);
      now.owed += dt * slow;
      while (now.owed >= STEP && !d.over) {
        stepDrop(d); now.owed -= STEP;
        for (const e of d.news) { tell(e); note(now.tally, e, d); }
        d.news.length = 0;
      }
      if (!now.hit && r.got + bankOf(d) >= goal) { now.hit = true; now.cheer = 1.1; world.party(180); play('goal'); buzz('good'); say('GOAL!'); }
      const p = now.pop;
      p.at -= dt; now.hud -= dt;
      if (p.n && p.at <= 0) {
        const at = world.spot(p.x, p.y), heat = Math.min(4, Math.floor(p.chain / 12));
        pops.current?.show(at.x * width, at.y * height, `+${short(p.n)}`, POP_COLORS[heat], 20 + Math.min(20, p.chain * 0.45));
        p.n = 0; p.at = 0.06;
      }
      if (now.hud <= 0 || d.over) { now.hud = 0.08; setHud({ points: d.points, mult: d.mult, coons: d.coons.length, sum: bankOf(d), chain: d.chain }); }
      if (d.over) {
        setTotal({ points: d.points, mult: d.mult, sum: bankOf(d) }); play('total');
        go('count');
        later(1.5, () => settled(bank(now.run, d)));
      }
    } else world.zoom(false);
    if (now.then && (now.wait -= dt) <= 0) { const run = now.then; now.then = null; run(); }
    world.update(dt, slow, now.snacks, now.phase === 'drop' ? now.drop : null, now.run.levels);
  };

  const openShop = () => { play('pick'); till.look(); world.dress(purse.current.suit); setShop(purse.current.suit); };
  const closeShop = () => { world.dress(purse.current.suit); setShop(null); };
  const wear = (s: Save, id: Suit) => { keep(s); world.dress(id); play('goal'); buzz('good'); world.party(100); };
  const take = (c: Costume) => {
    const s = purse.current;
    if (owns(s, c.id)) { keep({ ...s, suit: c.id }); world.dress(c.id); play('pick'); return; }
    if (c.price && 'usd' in c.price) { sell(skuOf(c.id), c.name, c.price.usd, 'Yours forever.'); return; }
    const next = buy(s, c.id);
    if (next) wear(next, c.id);
  };
  const gift = phase !== 'over' || !end || end.day !== null ? null : lent ? (owns(save, lent) ? null : lent) : freeTry(save.runs, untried(save)) as Suit | undefined;
  const flipSound = () => { const v = !sound; setSoundOn(v); setSound(v); AsyncStorage.setItem(SOUND_KEY, v ? 'on' : 'off').catch(() => {}); };

  const daily = () => {
    const now = dayOf(new Date()), d = purse.current.daily;
    setToday(now);
    if (d.day === now) share(); else start(now);
  };
  const share = () => {
    const d = purse.current.daily;
    play('pick');
    brag(shareText(d.day, d.drops, short(d.drops.reduce((a, b) => a + b, 0))));
  };
  const answer = async (yes: boolean) => {
    const on = yes && await askNudges().catch(() => false), next: Save = { ...purse.current, nudge: on ? 'on' : 'off' };
    play('pick'); keep(next); remind(next);
  };

  const goal = wantOf(run), got = run.got + (phase === 'drop' || phase === 'count' ? hud.sum : 0);
  const inGame = phase === 'aim' || phase === 'drop' || phase === 'count';
  return (
    <View style={s.root}>
      <View style={StyleSheet.absoluteFill}><Canvas flat camera={world.camera}><Loop world={world} onFrame={frame} /></Canvas></View>
      {phase === 'aim' && <View style={StyleSheet.absoluteFill} testID="pad" onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false} onResponderGrant={point} onResponderMove={point} onResponderRelease={launch} />}

      {inGame && (
        <>
          <View pointerEvents="none" style={[s.top, { paddingTop: inset.top + 6 }]}>
            <View style={s.row}>
              <View style={[s.pill, run.day !== null && { backgroundColor: specialOf(run.day).color }]}><Text style={s.pillText}>{run.day === null ? `NIGHT ${run.night}` : specialOf(run.day).name.toUpperCase()}</Text></View>
              <View style={s.lives}>{[0, 1, 2].map((i) => <CoonFace key={i} suit={lent ?? save.suit} size={32} off={i >= run.left - (phase === 'aim' ? 0 : 1)} />)}</View>
            </View>
            <Goal got={got} goal={goal} />
          </View>
          <View pointerEvents="none" style={[s.foot, { height: inset.bottom + 88, paddingBottom: inset.bottom }]}>
            {phase === 'aim' ? (
              <>
                {run.drops < 2 && <Outlined text="DRAG TO AIM, LET GO!" thick={2} style={s.hint} />}
                <View style={s.owned}>{[...POWERS, ...MIXES].filter((p) => run.levels[p.id]).map((p) => <View key={p.id} style={[s.own, { backgroundColor: p.color }]}><PowerPicture id={p.id} size={24} />{POWERS.some((b) => b.id === p.id) && <Text style={s.ownText}>{run.levels[p.id]}</Text>}</View>)}</View>
              </>
            ) : (
              <View style={s.score}>
                <View style={[s.side, { backgroundColor: '#1782FF' }]}><Text numberOfLines={1} adjustsFontSizeToFit style={s.sideText}>{short(hud.points)}</Text></View>
                <Outlined text="x" thick={2} style={s.times} />
                <View style={[s.side, { backgroundColor: HOT }]}><Text numberOfLines={1} adjustsFontSizeToFit style={s.sideText}>{hud.mult < 100 ? Math.round(hud.mult * 10) / 10 : short(hud.mult)}</Text></View>
                {hud.coons > 1 && <View style={s.crowd}><CoonFace suit={lent ?? save.suit} size={34} /><Text style={s.crowdText}>{hud.coons}</Text></View>}
              </View>
            )}
          </View>
        </>
      )}
      <Pops ref={pops} />
      {shout && inGame && phase !== 'count' && <Shout key={shout.id} text={shout.text} hue={shout.id} width={width} />}
      {phase === 'count' && total && <Count total={total} width={width} />}
      {phase === 'night' && <Shout text={`NIGHT ${run.night - 1}\nCLEARED!`} hue={1} width={width} long />}

      {phase === 'pick' && (
        <View style={s.veil}>
          <Outlined text="PICK A POWER" style={s.head} />
          <Text style={s.under}>{`${run.day === null ? `NIGHT ${run.night}` : 'DAILY'}  •  ${run.left} ${run.left === 1 ? 'DROP' : 'DROPS'} LEFT  •  ${run.day === null ? `${short(Math.max(0, goal - run.got))} TO GO` : short(run.total)}`}</Text>
          {cards.map((id, i) => <Card key={`${run.drops}${id}`} id={id} level={(run.levels[id] ?? 0) + 1} order={i} onPress={() => choose(id)} />)}
        </View>
      )}

      {phase === 'mix' && mixes[0] && <MixReveal key={mixes[0].id} id={mixes[0].id} fresh={mixes[0].fresh} width={width} onNext={nextMix} />}

      {phase === 'won' && (
        <View style={s.veil}>
          <Outlined text={'MACHINE\nEMPTY!'} style={s.huge} />
          <CoonFace suit="king" size={150} />
          <Text style={s.under}>{`You cleared all ${LAST} nights with`}</Text>
          <Outlined text={short(run.total)} style={{ ...s.huge, color: SUN }} />
          <Btn label="KEEP GOING" onPress={() => { play('pick'); deal(); }} style={s.wide} />
          <Btn small label="CASH OUT" color="#5B2BFF" onPress={() => finish(true)} style={s.wide} />
        </View>
      )}

      {phase === 'over' && end && !shop && (
        <View style={s.veil}>
          {end.day !== null ? <DailyResult day={end.day} total={short(end.total)} medal={medalOf(end.day, end.total)} /> : <>
          <Outlined text={end.won ? 'LEGEND!' : 'CAUGHT!'} style={{ ...s.huge, color: end.won ? SUN : '#FF6B7A' }} />
          {!end.won && <Text style={s.under}>{`Only ${short(end.short)} short on night ${run.night}`}</Text>}
          <Text style={[s.under, { marginTop: 8 }]}>{end.best ? 'NEW RECORD!' : 'TOTAL'}</Text>
          <Outlined text={short(end.total)} style={{ ...s.huge, fontSize: 52, lineHeight: 60, color: end.best ? SUN : '#fff' }} />
          </>}
          <View style={s.pay}><Coin size={26} /><Text style={s.payText}>+{end.coins}</Text>{end.streak > 0 && <><Flame /><Text style={s.payText}>{`NIGHT ${end.streak}`}</Text></>}</View>
          {end.fresh && (
            <View style={[s.card, { backgroundColor: end.fresh.color }]}>
              <View style={s.art}><PowerPicture id={end.fresh.id} size={50} /></View>
              <View style={{ flex: 1 }}><Text style={s.newTag}>NEW POWER!</Text><Text numberOfLines={1} adjustsFontSizeToFit style={s.cardName}>{end.fresh.name}</Text><Text style={s.cardText}>{end.fresh.what(1)}</Text></View>
            </View>
          )}
          {!end.fresh && !end.more && save.tasks.map((t) => <TaskRow key={t.k} task={t} />)}
          {!end.fresh && !end.more && (gift ? <Offer suit={gift} keep={!!lent} till={till} onTry={() => start(null, gift)} /> : <Near row={nearOf(save)} onPress={() => { play('pick'); setMedals(true); }} />)}
          {end.more && <Btn dark label="ONE MORE DROP" color={SUN} onPress={() => { again(g.current.run); setEnd(null); ready(); }} style={s.wide} />}
          {end.day !== null && <Btn dark label="SHARE" color={SUN} onPress={share} style={s.wide} />}
          <Btn label={end.day === null ? 'PLAY AGAIN' : 'PLAY MORE'} onPress={() => start()} style={s.wide} />
          <View style={s.pair}>
            <Btn small label="HOME" color="#5B2BFF" onPress={() => { play('pick'); setEnd(null); setLent(null); world.dress(purse.current.suit); g.current.run = newRun(); go('home'); }} style={{ flex: 1 }} />
            {end.day === null && <Btn small dark label="SHARE" color={SUN} onPress={() => { play('pick'); brag(`🦝🍩 I stole ${short(end.total)} points of snacks in Snaccoon. Beat that.`); }} style={{ flex: 1 }} />}
            <Btn small label="SHOP" color={HOT} onPress={openShop} style={{ flex: 1 }} />
          </View>
        </View>
      )}

      {(phase === 'home' || shop) && (
        <View pointerEvents="box-none" style={[s.top, s.row, { paddingTop: inset.top + 6 }]}>
          <View style={s.purse}><Coin size={24} /><Text style={s.purseText}>{short(save.coins)}</Text></View>
          {!shop && <Pressable accessibilityRole="button" accessibilityLabel={`Streak: ${save.streak.days}`} onPress={() => { play('pick'); setTodo(true); }} hitSlop={8} style={s.purse}><Flame size={24} /><Text style={s.purseText}>{save.streak.days}</Text></Pressable>}
          {shop ? <Pressable accessibilityRole="button" accessibilityLabel="Close shop" onPress={closeShop} hitSlop={8} style={[s.round, { backgroundColor: '#FF3D5E' }]}><Text style={s.x}>X</Text></Pressable>
            : <View style={{ flexDirection: 'row', gap: 6 }}><More font={font} look={[s.round, { backgroundColor: HOT }]} onTap={() => play('pick')} /><Pressable accessibilityRole="button" accessibilityLabel={sound ? 'Turn sound off' : 'Turn sound on'} onPress={flipSound} hitSlop={8} style={s.round}><Speaker on={sound} /></Pressable></View>}
        </View>
      )}
      {phase === 'home' && !shop && (
        <>
          <View pointerEvents="none" style={[s.title, { top: inset.top + 58 }]}><Title size={Math.min(60, width / 7)} /></View>
          <View style={[s.menu, { bottom: inset.bottom + 16 }]}>
            {save.best > 0 && <Outlined text={`BEST ${short(save.best)}`} thick={2} style={{ ...s.hint, color: SUN }} />}
            <DailyCard day={today} played={save.daily.day === today} total={short(save.daily.drops.reduce((a, b) => a + b, 0))} onPress={daily} />
            <Pulse><Btn label="PLAY" onPress={() => start()} style={{ height: 76 }} /></Pulse>
            <View style={s.pair}>
              <Btn small label="SHOP" color={HOT} onPress={openShop} style={{ flex: 1 }} />
              <Btn small label="POWERS" color="#1782FF" onPress={() => { play('pick'); setBook(true); }} style={{ flex: 1.15 }} />
              <Btn small label="TO-DO" color="#FF7A1A" onPress={() => { play('pick'); setTodo(true); }} style={{ flex: 1 }} />
            </View>
            <View><Btn small label="BADGES" color="#12A86B" onPress={() => { play('pick'); setMedals(true); }} /><Waiting n={readyIn(save)} /></View>
          </View>
        </>
      )}
      {book && <Book runs={save.runs} found={save.found} picked={picked} onPick={(p) => { play('tick', 0.7); setPicked(p); }} onClose={() => setBook(false)} />}
      {todo && <Todo save={save} day={today} onNudge={() => answer(save.nudge !== 'on')} onClose={() => setTodo(false)} />}
      {phase === 'home' && !shop && !book && !todo && !medals && save.runs > 0 && save.nudge === 'new' && <AskNudge day={today} onYes={() => answer(true)} onNo={() => answer(false)} />}
      {medals && <Badges rows={rowsOf(save)} bottom={inset.bottom} onTake={claimIt} onClose={() => { play('pick'); setMedals(false); }} />}
      {toasts[0] && phase !== 'drop' && <Toast key={toasts[0].id} text={toasts[0].text} pay={toasts[0].pay} top={inset.top + 8} />}
      {shop && (
        <ShopSheet save={save} till={till} tried={shop} bottom={inset.bottom} onTry={(id) => { play('tick', 0.7); setShop(id); world.dress(id); }} onTake={take}
          onAll={() => sell(ALL.sku, ALL.name, ALL.usd, ALL.what)} />
      )}
      {sale && <SaleBox sale={sale} till={till} onNo={() => setSale(null)} />}
    </View>
  );
}

const Goal = ({ got, goal }: { got: number; goal: number }) => {
  if (goal === Infinity) return <View style={[s.bar, { backgroundColor: SUN }]}><Text style={s.barText}>{`TOTAL ${short(got)}`}</Text></View>;
  const done = got >= goal;
  return (
    <View style={s.bar}>
      <View style={[s.fill, { width: `${Math.min(1, got / goal) * 100}%`, backgroundColor: done ? '#16C95F' : '#FF7A1A' }]} />
      <Text style={s.barText}>{done ? `${short(got)}  GOAL!` : `${short(got)} / ${short(goal)}`}</Text>
    </View>
  );
};

const LETTERS = ['#FFE14D', '#FF9A3D', '#FF6FB5', '#FF5470', '#C98BFF', '#5CC8FF', '#4BF0C8', '#A8F05A'];
function Title({ size }: { size: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { const l = Animated.loop(Animated.timing(v, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: NATIVE })); l.start(); return () => l.stop(); }, []);
  return (
    <View accessible accessibilityLabel="Snaccoon" style={{ flexDirection: 'row', justifyContent: 'center' }}>
      {[...'SNACCOON'].map((c, i) => {
        const at = 0.05 + i * 0.05;
        return <Animated.View key={i} style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, at, at + 0.08, at + 0.18, 1], outputRange: [0, 0, -14, 0, 0] }) }, { rotate: `${i % 2 ? 4 : -4}deg` }] }}><Outlined text={c} thick={4} style={{ ...font, fontSize: size, lineHeight: size * 1.2, color: LETTERS[i] }} /></Animated.View>;
      })}
    </View>
  );
}

function Pulse({ children }: { children: ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = (n: number) => Animated.timing(v, { toValue: n, duration: 480, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE });
    const l = Animated.loop(Animated.sequence([to(1), to(0)]));
    l.start();
    return () => l.stop();
  }, []);
  return <Animated.View style={{ transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }}>{children}</Animated.View>;
}

const NEON = ['#FFE14D', '#FF6FB5', '#7DF9FF', '#A8F05A', '#FF9A3D'];
function Shout({ text, hue, width, long }: { text: string; hue: number; width: number; long?: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: long ? 1500 : 1000, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start(); }, []);
  const color = NEON[hue % NEON.length], widest = Math.max(...text.split('\n').map((l) => l.length)), size = Math.min(58, (width - 30) / (widest * 0.74));
  return (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 12, borderRadius: 44, borderColor: color, opacity: v.interpolate({ inputRange: [0, 0.1, 0.8], outputRange: [0, 0.9, 0], extrapolate: 'clamp' }) }]} />
      <Animated.View pointerEvents="none" style={[s.shout, { opacity: v.interpolate({ inputRange: [0, 0.08, 0.7, 1], outputRange: [0, 1, 1, 0] }), transform: [{ rotate: '-5deg' }, { scale: v.interpolate({ inputRange: [0, 0.18, 0.3, 1], outputRange: [0.3, 1.2, 1, 1.06] }) }] }]}>
        <Outlined text={text} thick={5} style={{ ...font, fontSize: size, lineHeight: size * 1.15, textAlign: 'center', color }} />
      </Animated.View>
    </>
  );
}

function Count({ total, width }: { total: Total; width: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 1000, easing: Easing.linear, useNativeDriver: NATIVE }).start(); }, []);
  const text = short(total.sum), size = Math.min(76, (width - 50) / (text.length * 0.74));
  const slam = { opacity: v.interpolate({ inputRange: [0, 0.38, 0.42, 1], outputRange: [0, 0, 1, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 0.38, 0.56, 0.68, 1], outputRange: [2.4, 2.4, 0.9, 1.08, 1] }) }] };
  return (
    <View pointerEvents="none" style={s.count}>
      <Outlined text={`${short(total.points)} x ${total.mult < 100 ? Math.round(total.mult * 10) / 10 : short(total.mult)}`} style={s.sum} />
      <Animated.View style={slam}><Outlined text={text} thick={5} style={{ ...font, fontSize: size, lineHeight: size * 1.2, color: SUN }} /></Animated.View>
    </View>
  );
}

function Card({ id, level, order, onPress }: { id: Power; level: number; order: number; onPress: () => void }) {
  const p = infoOf(id), v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.sequence([Animated.delay(order * 90), Animated.spring(v, { toValue: 1, friction: 6, tension: 90, useNativeDriver: NATIVE })]).start(); }, []);
  return (
    <Animated.View style={{ alignSelf: 'stretch', transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [order % 2 ? 420 : -420, 0] }) }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${p.name}. ${p.what(level)}`} onPress={onPress} style={({ pressed }) => [s.card, { backgroundColor: p.color, minHeight: 116 }, pressed && { transform: [{ scale: 0.97 }] }]}>
        <View style={s.art}><PowerPicture id={id} size={60} /></View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={s.cardName}>{p.name}</Text>
          <Text style={s.cardText}>{p.what(level)}</Text>
          <View style={s.pips}>{Array.from({ length: TOP }, (_, i) => <View key={i} style={[s.pip, i < level && { backgroundColor: i === level - 1 ? SUN : '#fff' }]} />)}{level === 1 && <Text style={s.newTag}>NEW</Text>}</View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#120A3C', overflow: 'hidden' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 12, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: { height: 38, borderRadius: 14, borderWidth: 3, borderColor: INK, backgroundColor: HOT, paddingHorizontal: 12, justifyContent: 'center' },
  pillText: { ...font, color: '#fff', fontSize: 18 },
  lives: { flexDirection: 'row', gap: 4 },
  bar: { height: 38, borderRadius: 19, borderWidth: 4, borderColor: INK, backgroundColor: '#fff', overflow: 'hidden', justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  barText: { ...font, fontSize: 17, textAlign: 'center' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 6 },
  hint: { ...font, color: '#fff', fontSize: 19, textAlign: 'center' },
  owned: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5, paddingHorizontal: 10 },
  own: { flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 10, borderWidth: 2, borderColor: INK, paddingHorizontal: 4, height: 34 },
  ownText: { ...font, color: '#fff', fontSize: 15 },
  score: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  side: { minWidth: 104, maxWidth: 124, height: 54, borderRadius: 16, borderWidth: 4, borderColor: INK, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  sideText: { ...font, color: '#fff', fontSize: 25 },
  times: { ...font, color: '#fff', fontSize: 24 },
  crowd: { alignItems: 'center', flexDirection: 'row' },
  crowdText: { ...font, color: '#fff', fontSize: 20 },
  shout: { position: 'absolute', left: 0, right: 0, top: '30%', alignItems: 'center' },
  count: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(27,15,69,0.45)' },
  sum: { ...font, color: '#fff', fontSize: 30 },
  veil: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(27,15,69,0.82)', alignItems: 'center', justifyContent: 'center', padding: 18, gap: 10 },
  head: { ...font, color: SUN, fontSize: 34, textAlign: 'center' },
  huge: { ...font, color: '#fff', fontSize: 46, lineHeight: 52, textAlign: 'center' },
  under: { ...font, color: '#D9CFFF', fontSize: 14, textAlign: 'center' },
  card: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 24, borderWidth: 4, borderBottomWidth: 9, borderColor: INK, padding: 10 },
  art: { width: 76, height: 76, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.28)', alignItems: 'center', justifyContent: 'center' },
  cardName: { ...font, color: '#fff', fontSize: 20 },
  cardText: { ...font, color: INK, fontSize: 13, lineHeight: 17 },
  pips: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  pip: { width: 18, height: 9, borderRadius: 5, borderWidth: 2, borderColor: INK, backgroundColor: 'rgba(27,15,69,0.3)' },
  newTag: { ...font, color: SUN, fontSize: 13, textShadowColor: INK, textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } },
  pay: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderRadius: 16, borderWidth: 3, borderColor: INK, paddingHorizontal: 14, height: 42 },
  payText: { ...font, fontSize: 20 },
  wide: { alignSelf: 'stretch' },
  pair: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  purse: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, borderRadius: 16, borderWidth: 3, borderColor: INK, backgroundColor: '#fff', paddingHorizontal: 10 },
  purseText: { ...font, fontSize: 18 },
  round: { width: 44, height: 44, borderRadius: 16, borderWidth: 3, borderColor: INK, backgroundColor: '#5B2BFF', alignItems: 'center', justifyContent: 'center' },
  x: { ...font, color: '#fff', fontSize: 20 },
  title: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  menu: { position: 'absolute', left: 18, right: 18, gap: 10 },
});
