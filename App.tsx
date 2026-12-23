import AsyncStorage from '@react-native-async-storage/async-storage';
import { Bungee_400Regular } from '@expo-google-fonts/bungee/400Regular';
import { Canvas, useFrame } from '@react-three/fiber';
import { useFonts } from 'expo-font';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AdBreak, SHOP_H, SaleBox, ShopSheet, type Sale } from './src/Shop';
import { SHAPES, STEP, bankOf, newDrop, stepDrop, stock, type Drop, type Happening, type Snack } from './src/drop';
import { LAST, again, bank, coinsOf, goalOf, grow, newRun, short, type After, type Run } from './src/night';
import { drew, due, newPace, shouldWait } from './src/pace';
import { OPEN_AT_START, POWERS, TOP, infoOf, offer, openPowers, type Power, type PowerInfo } from './src/powers';
import type { Suit } from './src/raccoon';
import { ALL, COSTUMES, SKIP, VIDEO_COINS, buy, give, newSave, owns, readSave, type Costume, type Save } from './src/save';
import { play, playPop, setSound, startSound } from './src/sound';
import { Btn, Coin, CoonFace, Film, HOT, INK, NATIVE, Outlined, Pops, PowerPicture, SUN, Speaker, font, type PopsRef } from './src/ui';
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

type Phase = 'home' | 'aim' | 'drop' | 'count' | 'night' | 'pick' | 'over' | 'won';
type Hud = { points: number; mult: number; coons: number; sum: number; chain: number };
type Total = { points: number; mult: number; sum: number };
type End = { won: boolean; short: number; total: number; best: boolean; coins: number; fresh: PowerInfo | null; more: boolean };
type Game = { phase: Phase; run: Run; snacks: Snack[]; drop: Drop | null; aim: number; owed: number; cheer: number; hit: boolean; hud: number; wait: number; then: (() => void) | null; paid: number; pop: { n: number; x: number; y: number; chain: number; at: number } };
const NO_HUD: Hud = { points: 0, mult: 1, coons: 0, sum: 0, chain: 0 };
const fresh = () => stock(Math.floor(Math.random() * SHAPES), Math.random);
const newGame = (): Game => ({ phase: 'home', run: newRun(), snacks: fresh(), drop: null, aim: 0, owed: 0, cheer: 0, hit: false, hud: 0, wait: 0, then: null, paid: 0, pop: { n: 0, x: 0, y: 0, chain: 0, at: 0 } });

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
  const [book, setBook] = useState(false);
  const [sale, setSale] = useState<Sale | null>(null);
  const [ad, setAd] = useState<{ reward: string; then: () => void } | null>(null);
  const purse = useRef(save);

  const keep = (s: Save) => { purse.current = s; setSave(s); AsyncStorage.setItem(SAVE_KEY, JSON.stringify(s)).catch(() => {}); };
  const go = (p: Phase) => { g.current.phase = p; setPhase(p); };
  const later = (sec: number, then: () => void) => { g.current.wait = sec; g.current.then = then; };
  const say = (text: string) => setShout({ text, id: Date.now() });
  const reward = (text: string, then: () => void) => { if (purse.current.skip || purse.current.all) then(); else setAd({ reward: text, then }); };
  const sell = (name: string, usd: string, what: string, then: () => void) => setSale({ name, usd, what, give: () => { setSale(null); then(); play('goal'); buzz('good'); world.party(120); } });

  useEffect(() => {
    startSound();
    AsyncStorage.getItem(SAVE_KEY).then((t) => { const s = readSave(t); purse.current = s; setSave(s); world.dress(s.suit); }).catch(() => {});
    AsyncStorage.getItem(SOUND_KEY).then((v) => { if (v === 'off') { setSoundOn(false); setSound(false); } }).catch(() => {});
  }, []);
  useEffect(() => {
    const front = phase === 'home' || shop !== null;
    world.show(front);
    if (shop) world.fit(width / height, (inset.top + 58) / height, (SHOP_H + inset.bottom) / height, 6.8);
    else if (front) world.fit(width / height, (inset.top + 150) / height, (inset.bottom + 190) / height, 8.4);
    else world.fit(width / height, (inset.top + 92) / height, (inset.bottom + 92) / height);
  }, [phase, shop, width, height, inset.top, inset.bottom]);

  const ready = () => {
    const now = g.current;
    Object.assign(now, { snacks: fresh(), drop: null, aim: 0, owed: 0, cheer: 0, hit: false });
    setRun({ ...now.run }); setHud(NO_HUD); setTotal(null); setShout(null);
    world.light(now.run.night);
    world.aim(now.snacks, now.run.levels, 0);
    go('aim');
  };
  const start = () => { play('pick'); g.current.run = newRun(); g.current.paid = 0; setEnd(null); ready(); };
  const launch = () => {
    const now = g.current;
    if (now.phase !== 'aim') return;
    now.drop = newDrop(now.snacks, now.run.levels, now.aim, Math.floor(Math.random() * 1e9));
    world.aim(now.snacks, now.run.levels, null);
    play('drop'); buzz('heavy');
    go('drop');
  };
  const point = (e: GestureResponderEvent) => {
    const now = g.current;
    if (now.phase !== 'aim') return;
    now.aim = world.angleTo(e.nativeEvent.pageX / width, e.nativeEvent.pageY / height);
    world.aim(now.snacks, now.run.levels, now.aim);
  };
  const deal = () => {
    const list = offer(g.current.run.levels, purse.current.runs, Math.random);
    if (!list.length) { ready(); return; }
    setCards(list); setTotal(null); setRun({ ...g.current.run }); go('pick');
  };
  const choose = (p: Power) => { grow(g.current.run, p); play('pick'); buzz('good'); ready(); };

  /** Coins and records are settled whenever a run stops; one more drop only adds the difference. */
  const finish = (won: boolean) => {
    const now = g.current, r = now.run, s = purse.current, first = !r.helped, coins = coinsOf(r) - now.paid, runs = s.runs + (first ? 1 : 0);
    now.paid += coins;
    const opened = openPowers(runs).length > openPowers(s.runs).length ? openPowers(runs).at(-1)! : null;
    setEnd({ won, short: Math.max(0, goalOf(r.night) - r.got), total: r.total, best: r.total > s.best, coins, fresh: opened, more: !won && !r.helped && r.got >= goalOf(r.night) * 0.25 });
    keep({ ...s, runs, coins: s.coins + coins, best: Math.max(s.best, r.total), night: Math.max(s.night, r.night) });
    setRun({ ...r }); setTotal(null);
    if (!won) { play('lose'); buzz('bad'); }
    go('over');
  };
  const settled = (after: After) => {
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
      const r = now.run, goal = goalOf(r.night), last = d.coons.length === 1 ? d.coons[0] : null, sum = r.got + bankOf(d);
      tense = r.left === 1 && !!last && sum < goal && sum >= goal * 0.7 && last.y < 6;
      if (now.cheer > 0) { now.cheer -= dt; slow = 0.35; } else if (tense) slow = 0.4;
      world.zoom(tense, last?.x, last?.y);
      now.owed += dt * slow;
      while (now.owed >= STEP && !d.over) {
        stepDrop(d); now.owed -= STEP;
        for (const e of d.news) tell(e);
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

  const openShop = () => { play('pick'); world.dress(purse.current.suit); setShop(purse.current.suit); };
  const closeShop = () => { world.dress(purse.current.suit); setShop(null); };
  const wear = (s: Save, id: Suit) => { keep(s); world.dress(id); play('goal'); buzz('good'); world.party(100); };
  const take = (c: Costume) => {
    const s = purse.current;
    if (owns(s, c.id)) { keep({ ...s, suit: c.id }); world.dress(c.id); play('pick'); return; }
    if (c.price && 'usd' in c.price) { sell(c.name, c.price.usd, 'Yours forever.', () => { keep(give(purse.current, c.id)); world.dress(c.id); }); return; }
    const next = buy(s, c.id);
    if (next) wear(next, c.id);
  };
  const flipSound = () => { const v = !sound; setSoundOn(v); setSound(v); AsyncStorage.setItem(SOUND_KEY, v ? 'on' : 'off').catch(() => {}); };

  const goal = goalOf(run.night), got = run.got + (phase === 'drop' || phase === 'count' ? hud.sum : 0);
  const inGame = phase === 'aim' || phase === 'drop' || phase === 'count';
  return (
    <View style={s.root}>
      <View style={StyleSheet.absoluteFill}><Canvas flat camera={world.camera}><Loop world={world} onFrame={frame} /></Canvas></View>
      {phase === 'aim' && <View style={StyleSheet.absoluteFill} testID="pad" onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false} onResponderGrant={point} onResponderMove={point} onResponderRelease={launch} />}

      {inGame && (
        <>
          <View pointerEvents="none" style={[s.top, { paddingTop: inset.top + 6 }]}>
            <View style={s.row}>
              <View style={s.pill}><Text style={s.pillText}>NIGHT {run.night}</Text></View>
              <View style={s.lives}>{[0, 1, 2].map((i) => <CoonFace key={i} suit={save.suit} size={32} off={i >= run.left - (phase === 'aim' ? 0 : 1)} />)}</View>
            </View>
            <Goal got={got} goal={goal} />
          </View>
          <View pointerEvents="none" style={[s.foot, { height: inset.bottom + 88, paddingBottom: inset.bottom }]}>
            {phase === 'aim' ? (
              <>
                {run.drops < 2 && <Outlined text="DRAG TO AIM, LET GO!" thick={2} style={s.hint} />}
                <View style={s.owned}>{POWERS.filter((p) => run.levels[p.id]).map((p) => <View key={p.id} style={[s.own, { backgroundColor: p.color }]}><PowerPicture id={p.id} size={24} /><Text style={s.ownText}>{run.levels[p.id]}</Text></View>)}</View>
              </>
            ) : (
              <View style={s.score}>
                <View style={[s.side, { backgroundColor: '#1782FF' }]}><Text numberOfLines={1} adjustsFontSizeToFit style={s.sideText}>{short(hud.points)}</Text></View>
                <Outlined text="x" thick={2} style={s.times} />
                <View style={[s.side, { backgroundColor: HOT }]}><Text numberOfLines={1} adjustsFontSizeToFit style={s.sideText}>{hud.mult < 100 ? Math.round(hud.mult * 10) / 10 : short(hud.mult)}</Text></View>
                {hud.coons > 1 && <View style={s.crowd}><CoonFace suit={save.suit} size={34} /><Text style={s.crowdText}>{hud.coons}</Text></View>}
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
          <Text style={s.under}>{`NIGHT ${run.night}  •  ${run.left} ${run.left === 1 ? 'DROP' : 'DROPS'} LEFT  •  ${short(Math.max(0, goal - run.got))} TO GO`}</Text>
          {cards.map((id, i) => <Card key={`${run.drops}${id}`} id={id} level={(run.levels[id] ?? 0) + 1} order={i} onPress={() => choose(id)} />)}
        </View>
      )}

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
          <Outlined text={end.won ? 'LEGEND!' : 'CAUGHT!'} style={{ ...s.huge, color: end.won ? SUN : '#FF6B7A' }} />
          {!end.won && <Text style={s.under}>{`Only ${short(end.short)} short on night ${run.night}`}</Text>}
          <Text style={[s.under, { marginTop: 8 }]}>{end.best ? 'NEW RECORD!' : 'TOTAL'}</Text>
          <Outlined text={short(end.total)} style={{ ...s.huge, fontSize: 52, lineHeight: 60, color: end.best ? SUN : '#fff' }} />
          <View style={s.pay}><Coin size={26} /><Text style={s.payText}>+{end.coins}</Text></View>
          {end.fresh && (
            <View style={[s.card, { backgroundColor: end.fresh.color }]}>
              <View style={s.art}><PowerPicture id={end.fresh.id} size={50} /></View>
              <View style={{ flex: 1 }}><Text style={s.newTag}>NEW POWER!</Text><Text numberOfLines={1} adjustsFontSizeToFit style={s.cardName}>{end.fresh.name}</Text><Text style={s.cardText}>{end.fresh.what(1)}</Text></View>
            </View>
          )}
          {end.more && <Btn dark label="ONE MORE DROP" color={SUN} icon={<Film size={26} />} onPress={() => reward('+1 drop', () => { again(g.current.run); setEnd(null); ready(); })} style={s.wide} />}
          <Btn label="PLAY AGAIN" onPress={start} style={s.wide} />
          <View style={s.pair}>
            <Btn small label="HOME" color="#5B2BFF" onPress={() => { play('pick'); setEnd(null); g.current.run = newRun(); go('home'); }} style={{ flex: 1 }} />
            <Btn small label="SHOP" color={HOT} onPress={openShop} style={{ flex: 1 }} />
          </View>
        </View>
      )}

      {(phase === 'home' || shop) && (
        <View pointerEvents="box-none" style={[s.top, s.row, { paddingTop: inset.top + 6 }]}>
          <View style={s.purse}><Coin size={24} /><Text style={s.purseText}>{short(save.coins)}</Text></View>
          {shop ? <Pressable accessibilityRole="button" accessibilityLabel="Close shop" onPress={closeShop} hitSlop={8} style={[s.round, { backgroundColor: '#FF3D5E' }]}><Text style={s.x}>X</Text></Pressable>
            : <Pressable accessibilityRole="button" accessibilityLabel={sound ? 'Turn sound off' : 'Turn sound on'} onPress={flipSound} hitSlop={8} style={s.round}><Speaker on={sound} /></Pressable>}
        </View>
      )}
      {phase === 'home' && !shop && (
        <>
          <View pointerEvents="none" style={[s.title, { top: inset.top + 58 }]}><Title size={Math.min(60, width / 7)} /></View>
          <View style={[s.menu, { bottom: inset.bottom + 16 }]}>
            {save.best > 0 && <Outlined text={`BEST ${short(save.best)}`} thick={2} style={{ ...s.hint, color: SUN }} />}
            <Pulse><Btn label="PLAY" onPress={start} style={{ height: 76 }} /></Pulse>
            <View style={s.pair}>
              <Btn small label="SHOP" color={HOT} onPress={openShop} style={{ flex: 1 }} />
              <Btn small label={`POWERS ${openPowers(save.runs).length}/${POWERS.length}`} color="#1782FF" onPress={() => { play('pick'); setBook(true); }} style={{ flex: 1.35 }} />
            </View>
          </View>
        </>
      )}
      {book && <Book runs={save.runs} onClose={() => setBook(false)} />}
      {shop && (
        <ShopSheet save={save} tried={shop} bottom={inset.bottom} onTry={(id) => { play('tick', 0.7); setShop(id); world.dress(id); }} onTake={take}
          onVideo={() => reward(`+${VIDEO_COINS} coins`, () => { keep({ ...purse.current, coins: purse.current.coins + VIDEO_COINS }); play('goal'); })}
          onAll={() => sell(ALL.name, ALL.usd, ALL.what, () => keep({ ...purse.current, all: true, suits: COSTUMES.map((c) => c.id) }))}
          onSkip={() => sell(SKIP.name, SKIP.usd, SKIP.what, () => keep({ ...purse.current, skip: true }))} />
      )}
      {sale && <SaleBox sale={sale} onNo={() => setSale(null)} />}
      {ad && <AdBreak reward={ad.reward} onDone={() => { setAd(null); ad.then(); }} />}
    </View>
  );
}

const Goal = ({ got, goal }: { got: number; goal: number }) => {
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

const Book = ({ runs, onClose }: { runs: number; onClose: () => void }) => {
  const open = openPowers(runs).length;
  return (
    <View style={s.veil}>
      <Outlined text="POWERS" style={s.head} />
      <View style={s.book}>
        {POWERS.map((p, i) => (
          <View key={p.id} style={[s.page, { backgroundColor: i < open ? p.color : '#3B2C74' }]}>
            {i < open ? <PowerPicture id={p.id} size={50} /> : <Text style={s.ask}>?</Text>}
            <Text numberOfLines={2} style={s.pageText}>{i < open ? p.name : `Play ${i + 1 - OPEN_AT_START - runs} more`}</Text>
          </View>
        ))}
      </View>
      <Btn label="GOT IT" onPress={onClose} style={s.wide} />
    </View>
  );
};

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
  book: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  page: { width: '30.500%', height: 112, borderRadius: 18, borderWidth: 3, borderBottomWidth: 6, borderColor: INK, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 4 },
  pageText: { ...font, color: '#fff', fontSize: 12, textAlign: 'center' },
  ask: { ...font, color: '#8E7BD8', fontSize: 38, lineHeight: 50 },
});
