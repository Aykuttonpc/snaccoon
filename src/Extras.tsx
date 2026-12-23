import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { giftOf, specialOf, visit, type Medal } from './daily';
import { MIXES, OPEN_AT_START, POWERS, infoOf, openPowers, type Mix, type Power } from './powers';
import type { Save } from './save';
import { payOf, sayOf, wantOf, type Open } from './tasks';
import { Btn, Coin, CoonFace, Flame, HOT, INK, NATIVE, Outlined, PowerPicture, SUN, font } from './ui';

const MEDAL: Record<Medal, string> = { gold: '#FFC928', silver: '#C9D6EA', bronze: '#E0894A' };

export function DailyCard({ day, played, total, onPress }: { day: number; played: boolean; total: string; onPress: () => void }) {
  const sp = specialOf(day);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Daily machine: ${sp.name}`} onPress={onPress} style={({ pressed }) => [s.daily, { backgroundColor: sp.color }, pressed && { transform: [{ scale: 0.97 }] }]}>
      <View style={{ flex: 1 }}>
        <Text style={s.tag}>{played ? 'TONIGHT YOU GOT' : "TONIGHT'S MACHINE"}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={s.name}>{played ? total : sp.name}</Text>
      </View>
      <View style={s.go}><Text style={s.goText}>{played ? 'SHARE' : 'GO!'}</Text></View>
    </Pressable>
  );
}

export function DailyResult({ day, total, medal }: { day: number; total: string; medal: Medal }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.spring(v, { toValue: 1, friction: 4, tension: 60, useNativeDriver: NATIVE }).start(); }, []);
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Text style={s.soft}>{`DAILY #${day}  •  ${specialOf(day).name.toUpperCase()}`}</Text>
      <Animated.View style={[s.medal, { backgroundColor: MEDAL[medal], transform: [{ scale: v }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-90deg', '-6deg'] }) }] }]}><CoonFace suit={medal === 'gold' ? 'king' : 'plain'} size={84} /></Animated.View>
      <Outlined text={total} style={{ ...font, fontSize: 52, lineHeight: 60, color: SUN }} />
    </View>
  );
}

export const TaskRow = ({ task }: { task: Open }) => {
  const want = wantOf(task.k);
  return (
    <View style={s.task}>
      <View style={[s.fill, { width: `${(task.at / want) * 100}%` }]} />
      <Text numberOfLines={1} adjustsFontSizeToFit style={s.taskText}>{sayOf(task.k)}</Text>
      <Text style={s.taskText}>{`${task.at}/${want}`}</Text>
      <View style={s.pay}><Coin size={16} /><Text style={s.payText}>{payOf(task.k)}</Text></View>
    </View>
  );
};

export function Todo({ save, day, onNudge, onClose }: { save: Save; day: number; onNudge: () => void; onClose: () => void }) {
  const played = save.streak.days > 0 && save.streak.last === day, next = played ? save.streak.days : visit(save.streak, day).days, week = Math.floor((next - 1) / 7) * 7;
  return (
    <View style={s.veil}>
      <Outlined text="TO-DO" style={s.head} />
      {save.tasks.map((t) => <TaskRow key={t.k} task={t} />)}
      <View style={s.streak}>
        <View style={s.line}><Flame size={30} /><Text style={s.big}>{`${played ? next : next - 1} ${(played ? next : next - 1) === 1 ? 'NIGHT' : 'NIGHTS'}`}</Text></View>
        <View style={s.week}>
          {Array.from({ length: 7 }, (_, i) => {
            const n = week + i + 1, done = n < next || (n === next && played);
            return (
              <View key={n} style={[s.day, done && { backgroundColor: '#FF6A13' }, n === next && !played && { backgroundColor: SUN }]}>
                <Text style={[s.dayText, done && { color: '#fff' }]}>{n}</Text><Text style={[s.gift, done && { color: '#fff' }]}>+{giftOf(n)}</Text>
              </View>
            );
          })}
        </View>
        <Text style={s.small}>Play once a day. Missing one is fine.</Text>
      </View>
      <Pressable accessibilityRole="switch" accessibilityLabel="Reminders" accessibilityState={{ checked: save.nudge === 'on' }} onPress={onNudge} style={s.toggle}>
        <Text style={[s.taskText, { flex: 1 }]}>REMINDERS</Text>
        <View style={[s.track, save.nudge === 'on' && { backgroundColor: '#16C95F', alignItems: 'flex-end' }]}><View style={s.knob} /></View>
      </Pressable>
      <Btn label="GOT IT" onPress={onClose} style={s.wide} />
    </View>
  );
}

export const AskNudge = ({ day, onYes, onNo }: { day: number; onYes: () => void; onNo: () => void }) => (
  <View style={s.veil}>
    <CoonFace suit="ninja" size={130} />
    <Outlined text={'WANT A HEADS-UP?'} style={s.head} />
    <Text style={s.soft}>{`A new machine opens every night. Tomorrow it's ${specialOf(day + 1).name}. Rocky can remind you, once a day at most. Turn it off anytime in TO-DO.`}</Text>
    <Btn label="REMIND ME" onPress={onYes} style={s.wide} />
    <Btn small label="NO THANKS" color="#5B2BFF" onPress={onNo} style={s.wide} />
  </View>
);

export function MixReveal({ id, fresh, width, onNext }: { id: Mix; fresh: boolean; width: number; onNext: () => void }) {
  const v = useRef(new Animated.Value(0)).current, m = MIXES.find((x) => x.id === id)!;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: NATIVE }).start(); }, []);
  const half = (i: 0 | 1) => {
    const far = (i ? 1 : -1) * (width / 2 + 60);
    return <Animated.View style={[s.half, { backgroundColor: infoOf(m.of[i]).color, opacity: v.interpolate({ inputRange: [0, 0.44, 0.46, 1], outputRange: [1, 1, 0, 0] }), transform: [{ translateX: v.interpolate({ inputRange: [0, 0.28, 0.36, 0.45, 1], outputRange: [far, far / 3.2, far / 2.6, 0, 0] }) }] }]}><PowerPicture id={m.of[i]} size={72} /></Animated.View>;
  };
  const late = { opacity: v.interpolate({ inputRange: [0, 0.6, 0.72, 1], outputRange: [0, 0, 1, 1] }) };
  return (
    <View style={s.veil}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#fff', opacity: v.interpolate({ inputRange: [0, 0.44, 0.46, 0.7, 1], outputRange: [0, 0, 0.9, 0, 0] }) }]} />
      <Text style={s.soft}>{`${infoOf(m.of[0]).name} + ${infoOf(m.of[1]).name}`}</Text>
      <View style={s.stage}>
        {half(0)}{half(1)}
        <Animated.View style={[s.whole, { backgroundColor: m.color, opacity: v.interpolate({ inputRange: [0, 0.44, 0.46, 1], outputRange: [0, 0, 1, 1] }), transform: [{ scale: v.interpolate({ inputRange: [0, 0.45, 0.58, 0.68, 1], outputRange: [0.4, 0.4, 1.25, 0.95, 1] }) }] }]}><PowerPicture id={id} size={120} /></Animated.View>
      </View>
      <Animated.View style={[late, { alignItems: 'center', gap: 8 }]}>
        <Text style={s.found}>{fresh ? 'SECRET POWER FOUND!' : 'SECRET POWER!'}</Text>
        <Outlined text={m.name} style={{ ...s.head, fontSize: 36, lineHeight: 42 }} />
        <Text style={s.soft}>{m.what(1)}</Text>
      </Animated.View>
      <Btn label="LET'S GO" onPress={onNext} style={s.wide} />
    </View>
  );
}

export const Book = ({ runs, found, picked, onPick, onClose }: { runs: number; found: Mix[]; picked: Power; onPick: (p: Power) => void; onClose: () => void }) => {
  const open = openPowers(runs).map((p) => p.id), at = POWERS.findIndex((p) => p.id === picked), mix = MIXES.find((m) => m.id === picked);
  const known = mix ? found.includes(mix.id) : open.includes(POWERS[at].id);
  const title = known ? infoOf(picked).name : '???';
  const text = !mix ? (known ? infoOf(picked).what(1) : `Play ${at + 1 - OPEN_AT_START - runs} more to open it`)
    : known ? `${infoOf(mix.of[0]).name} + ${infoOf(mix.of[1]).name}. ${mix.what(1)}` : `Level 2 ${infoOf(mix.of[0]).name} + level 2 of something else`;
  const box = (id: Power, yes: boolean, small?: boolean) => (
    <Pressable key={id} accessibilityRole="button" accessibilityLabel={yes ? infoOf(id).name : 'Unknown power'} onPress={() => onPick(id)} style={[s.box, small && s.boxSmall, { backgroundColor: yes ? infoOf(id).color : '#3B2C74' }, id === picked && { borderColor: SUN }]}>
      {yes ? <PowerPicture id={id} size={small ? 38 : 42} /> : <Text style={s.ask}>?</Text>}
    </Pressable>
  );
  return (
    <View style={[s.veil, { gap: 8 }]}>
      <Outlined text="POWERS" style={s.head} />
      <View style={s.book}>{POWERS.map((p) => box(p.id, open.includes(p.id)))}</View>
      <Text style={s.found}>{`SECRETS ${found.length}/${MIXES.length}`}</Text>
      <View style={s.book}>{MIXES.map((m) => box(m.id, found.includes(m.id), true))}</View>
      <View style={[s.info, { backgroundColor: known ? infoOf(picked).color : '#3B2C74' }]}><Text numberOfLines={1} adjustsFontSizeToFit style={s.name}>{title}</Text><Text numberOfLines={2} style={s.infoText}>{text}</Text></View>
      <Btn label="GOT IT" onPress={onClose} style={s.wide} />
    </View>
  );
};

/** Slides in for a finished task without stopping the game. */
export function Toast({ text, pay, top }: { text: string; pay: number; top: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(v, { toValue: 1, duration: 2300, easing: Easing.linear, useNativeDriver: NATIVE }).start(); }, []);
  return (
    <Animated.View pointerEvents="none" style={[s.toast, { top, transform: [{ translateY: v.interpolate({ inputRange: [0, 0.1, 0.14, 0.88, 1], outputRange: [-170, 6, 0, 0, -170] }) }] }]}>
      <View style={{ flex: 1 }}><Text style={s.done}>DONE!</Text><Text numberOfLines={1} adjustsFontSizeToFit style={s.taskText}>{text}</Text></View>
      <Coin size={26} /><Text style={s.big}>+{pay}</Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  veil: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(27,15,69,0.9)', alignItems: 'center', justifyContent: 'center', padding: 18, gap: 10 },
  head: { ...font, color: SUN, fontSize: 32, lineHeight: 38, textAlign: 'center' },
  soft: { ...font, color: '#E4DCFF', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  wide: { alignSelf: 'stretch' },
  daily: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 64, borderRadius: 20, borderWidth: 4, borderBottomWidth: 8, borderColor: INK, paddingHorizontal: 12 },
  tag: { ...font, color: INK, fontSize: 12 },
  name: { ...font, color: '#fff', fontSize: 20, lineHeight: 24 },
  go: { backgroundColor: SUN, borderRadius: 12, borderWidth: 3, borderColor: INK, paddingHorizontal: 10, height: 36, justifyContent: 'center' },
  goText: { ...font, fontSize: 16 },
  medal: { width: 116, height: 116, borderRadius: 58, borderWidth: 5, borderColor: INK, alignItems: 'center', justifyContent: 'center' },
  task: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, borderRadius: 14, borderWidth: 3, borderColor: INK, backgroundColor: '#fff', paddingHorizontal: 10, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#7DF0A8' },
  taskText: { ...font, fontSize: 13, flexShrink: 1 },
  pay: { flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 'auto' },
  payText: { ...font, fontSize: 14 },
  streak: { alignSelf: 'stretch', backgroundColor: '#fff', borderRadius: 20, borderWidth: 4, borderColor: INK, padding: 10, gap: 8, alignItems: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  big: { ...font, fontSize: 22 },
  week: { flexDirection: 'row', gap: 4, alignSelf: 'stretch' },
  day: { flex: 1, height: 48, borderRadius: 10, borderWidth: 2, borderColor: INK, backgroundColor: '#EDE7FF', alignItems: 'center', justifyContent: 'center' },
  dayText: { ...font, fontSize: 15 },
  gift: { ...font, fontSize: 9 },
  small: { ...font, fontSize: 11, textAlign: 'center' },
  toggle: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', height: 48, borderRadius: 14, borderWidth: 3, borderColor: INK, backgroundColor: '#fff', paddingHorizontal: 10 },
  track: { width: 58, height: 30, borderRadius: 15, borderWidth: 3, borderColor: INK, backgroundColor: '#CFC6EA', padding: 1, justifyContent: 'center', alignItems: 'flex-start' },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', borderWidth: 2, borderColor: INK },
  stage: { height: 180, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  half: { position: 'absolute', width: 104, height: 104, borderRadius: 26, borderWidth: 4, borderColor: INK, alignItems: 'center', justifyContent: 'center' },
  whole: { width: 160, height: 160, borderRadius: 40, borderWidth: 5, borderColor: INK, alignItems: 'center', justifyContent: 'center' },
  found: { ...font, color: '#7DF9FF', fontSize: 16, textAlign: 'center' },
  book: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', maxWidth: 372 },
  box: { width: 50, height: 58, borderRadius: 14, borderWidth: 3, borderColor: INK, alignItems: 'center', justifyContent: 'center' },
  boxSmall: { height: 50 },
  ask: { ...font, color: '#8E7BD8', fontSize: 24 },
  info: { alignSelf: 'stretch', height: 92, borderRadius: 18, borderWidth: 4, borderColor: INK, paddingHorizontal: 12, justifyContent: 'center', gap: 2 },
  infoText: { ...font, color: '#fff', fontSize: 13, lineHeight: 17 },
  toast: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: SUN, borderRadius: 18, borderWidth: 4, borderColor: INK, paddingHorizontal: 12, height: 62 },
  done: { ...font, color: HOT, fontSize: 13 },
});
