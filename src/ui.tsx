import { forwardRef, useImperativeHandle, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { mixOf, type Base, type Power } from './powers';
import type { Suit } from './raccoon';

export const INK = '#1B0F45', HOT = '#FF2E88', SUN = '#FFE14D';
export const font: TextStyle = { fontFamily: Platform.OS === 'ios' ? 'Bungee-Regular' : 'Bungee_400Regular', color: INK };
export const NATIVE = Platform.OS !== 'web';

const EDGE = [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7]];
/** Text with a thick dark edge, drawn as copies because phones have no stroke for text. */
export function Outlined({ text, style, edge = INK, thick = 3 }: { text: string; style: TextStyle; edge?: string; thick?: number }) {
  return (
    <View accessible accessibilityLabel={text}>
      {EDGE.map(([x, y], i) => <Text key={i} aria-hidden style={[style, { position: 'absolute', left: x * thick, top: y * thick, right: -x * thick, color: edge }]}>{text}</Text>)}
      <Text aria-hidden style={[style, { position: 'absolute', left: 0, right: 0, top: thick * 2, color: edge }]}>{text}</Text>
      <Text style={style}>{text}</Text>
    </View>
  );
}

export function Btn({ label, onPress, color = '#16C95F', small, icon, style, name, dark }: { label: string; onPress: () => void; color?: string; small?: boolean; icon?: ReactNode; style?: StyleProp<ViewStyle>; name?: string; dark?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={name ?? label} onPress={onPress} style={({ pressed }) => [u.btn, small && u.small, { backgroundColor: color }, pressed && { transform: [{ scale: 0.96 }] }, style]}>
      {icon}
      <Text numberOfLines={1} adjustsFontSizeToFit style={[u.btnText, small && { fontSize: 15 }, dark && { color: INK }]}>{label}</Text>
    </Pressable>
  );
}

export const Coin = ({ size = 20 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Circle cx={12} cy={12} r={10} fill="#FFC21A" stroke={INK} strokeWidth={2} /><Path d="M12 6l1.8 3.8 4.2.5-3.1 2.8.8 4.1-3.7-2-3.7 2 .8-4.1-3.1-2.8 4.2-.5z" fill="#FFF3B0" /></Svg>
);
export const Film = ({ size = 20, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Rect x={2} y={4} width={20} height={16} rx={4} fill={color} stroke={INK} strokeWidth={2} /><Path d="M10 8.500l6 3.5-6 3.500z" fill={INK} /></Svg>
);
export const Speaker = ({ on, size = 24 }: { on: boolean; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M3 9v6h4l6 5V4L7 9z" fill="#fff" />{on ? <Path d="M16 8q3 4 0 8M19 5q5 7 0 14" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" /> : <Path d="M16 9l5 6M21 9l-5 6" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" />}</Svg>
);

const LINE = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
export function CoonFace({ suit = 'plain', size, off }: { suit?: Suit; size: number; off?: boolean }) {
  const fur = off ? '#5B4C95' : suit === 'shark' ? '#4FB4FF' : '#A7ADC9', pale = off ? '#6F60AA' : '#FFFFFF', mask = off ? '#3B2C74' : '#3A3560';
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      {suit === 'astro' && <Circle cx={30} cy={32} r={27} fill="#DDF3FF" {...LINE} />}
      {suit !== 'shark' && <G><Path d="M11 25L10 9L25 15z" fill={fur} {...LINE} /><Path d="M49 25L50 9L35 15z" fill={fur} {...LINE} /></G>}
      {suit === 'shark' && <Path d="M22 14Q30 8 33 -1Q41 8 39 16z" fill={fur} {...LINE} />}
      <Path d="M6 35Q8 13 30 13Q52 13 54 35Q50 53 30 54Q10 53 6 35z" fill={fur} {...LINE} />
      <Path d="M11 33Q14 23 30 26Q46 23 49 33Q45 42 36 39L30 37L24 39Q15 42 11 33z" fill={suit === 'ninja' ? '#E5303A' : mask} />
      <Path d="M13 27Q19 20 26 24Q19 25 13 30zM47 27Q41 20 34 24Q41 25 47 30z" fill={pale} />
      <Ellipse cx={30} cy={44} rx={10} ry={7.5} fill={pale} />
      {!off && <G><Circle cx={21} cy={32} r={5} fill="#fff" /><Circle cx={39} cy={32} r={5} fill="#fff" /><Circle cx={22} cy={32.5} r={2.7} fill={INK} /><Circle cx={38} cy={32.5} r={2.7} fill={INK} /></G>}
      <Ellipse cx={30} cy={40} rx={4} ry={3} fill={INK} />
      {!off && <Path d="M24 46q6 6 12 0" fill="#FF5470" {...LINE} strokeWidth={2} />}
      {suit === 'shark' && <Path d="M9 25l5 5 4-6 6 5 6-6 6 6 6-5 4 6 5-5" fill="none" stroke="#fff" strokeWidth={3} />}
      {suit === 'party' && <G><Path d="M20 16L31 -1L41 16z" fill={HOT} {...LINE} /><Path d="M25 10l12 3" stroke={SUN} strokeWidth={3} /></G>}
      {suit === 'king' && <Path d="M16 17L14 2L24 9L30 0L36 9L46 2L44 17z" fill="#FFC21A" {...LINE} />}
      {suit === 'cowboy' && <G><Path d="M19 14Q20 1 27 4Q30 6 33 4Q40 1 41 14z" fill="#B96A2C" {...LINE} /><Path d="M3 14Q30 24 57 14Q50 21 30 21Q10 21 3 14z" fill="#B96A2C" {...LINE} /></G>}
      {suit === 'pizza' && <G><Path d="M12 17Q30 7 48 17L30 -1z" fill="#FFC93B" {...LINE} /><Circle cx={26} cy={11} r={2.6} fill="#E5303A" /><Circle cx={35} cy={12} r={2.6} fill="#E5303A" /></G>}
      {suit === 'astro' && <Path d="M10 22Q15 12 25 10" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" />}
    </Svg>
  );
}

const can = (x: number, c: string) => <G><Rect x={x} y={14} width={20} height={34} rx={5} fill={c} {...LINE} /><Path d={`M${x + 1} 26h18v9h-18z`} fill="#fff" /></G>;
const head = (x: number, y: number, r: number, k = 0) => <G key={k}><Path d={`M${x - r} ${y - r * 0.3}l${r * 0.1} ${-r}l${r * 0.8} ${r * 0.5}zM${x + r} ${y - r * 0.3}l${-r * 0.1} ${-r}l${-r * 0.8} ${r * 0.5}z`} fill="#A7ADC9" {...LINE} /><Circle cx={x} cy={y} r={r} fill="#A7ADC9" {...LINE} /><Rect x={x - r * 0.8} y={y - r * 0.35} width={r * 1.6} height={r * 0.6} rx={r * 0.3} fill={INK} /><Circle cx={x - r * 0.4} cy={y - r * 0.05} r={r * 0.17} fill="#fff" /><Circle cx={x + r * 0.4} cy={y - r * 0.05} r={r * 0.17} fill="#fff" /><Circle cx={x} cy={y + r * 0.42} r={r * 0.16} fill={INK} /></G>;
const PICTURE: Record<Base, ReactNode> = {
  split: <G>{head(18, 34, 13, 1)}{head(43, 27, 13, 2)}</G>,
  soda: <G><Path d="M30 1l5 9 9-5-2 10 10 2-8 7H16l-8-7 10-2-2-10 9 5z" fill="#fff" {...LINE} />{can(20, '#FF2E4D')}</G>,
  chips: <G><Path d="M30 3Q48 20 44 34Q42 50 30 53Q16 50 16 36Q17 28 23 24Q24 31 28 31Q33 20 30 3z" fill="#FFB300" {...LINE} /><Path d="M30 30Q38 38 36 45Q34 50 30 50Q23 48 24 42Q25 37 30 30z" fill="#FFF3B0" /></G>,
  magnet: <G><Path d="M12 10h12v22a6 6 0 0012 0V10h12v22a18 18 0 01-36 0z" fill="#FF5470" {...LINE} /><Path d="M12 10h12v9H12zM36 10h12v9H36z" fill="#fff" {...LINE} /></G>,
  candy: <G><Path d="M16 30L3 19V41zM44 30L57 19V41z" fill="#FF7EC8" {...LINE} /><Circle cx={30} cy={30} r={15} fill="#fff" {...LINE} /><Path d="M30 15Q42 25 30 30Q18 35 30 45Q15 44 15 30Q16 16 30 15z" fill={HOT} /></G>,
  cousin: <G>{head(30, 32, 18)}<Path d="M13 19Q30 3 47 19L55 21Q53 25 45 24H15z" fill="#E5303A" {...LINE} /></G>,
  rubber: <G><Path d="M17 36L43 40L17 45L43 49L17 54" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" /><Path d="M17 36L43 40L17 45L43 49L17 54" fill="none" stroke="#fff" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />{head(30, 22, 14)}</G>,
  chonk: <G>{head(30, 32, 23)}</G>,
  zap: <Path d="M35 2L11 33H27L21 57L49 23H32z" fill="#fff" {...LINE} />,
  restock: <G><Path d="M47 21A20 20 0 1050 33" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" /><Path d="M47 21A20 20 0 1050 33" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" /><Path d="M53 6L51 26L34 17z" fill="#fff" {...LINE} /></G>,
  midas: <G><Ellipse cx={30} cy={39} rx={14} ry={11} fill="#FFF3B0" {...LINE} />{[[12, 25], [23, 13], [37, 13], [48, 25]].map(([x, y]) => <Ellipse key={x} cx={x} cy={y} rx={6} ry={7.5} fill="#FFF3B0" {...LINE} />)}</G>,
  chain: <G><Path d="M6 20Q30 0 54 20Q56 52 30 55Q4 52 6 20z" fill={INK} /><Path d="M9 21L16 31L23 18L30 29L37 18L44 31L51 21Q30 5 9 21z" fill="#fff" /><Path d="M14 42Q30 34 46 42Q40 53 30 53Q20 53 14 42z" fill="#FF8DA6" /></G>,
};
/** A secret power is drawn as its two halves, so the picture tells the recipe. */
export const PowerPicture = ({ id, size }: { id: Power; size: number }) => {
  const mix = mixOf(id);
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      {mix ? <><G transform="translate(-1 -1) scale(0.66)">{PICTURE[mix.of[0]]}</G><G transform="translate(21 21) scale(0.66)">{PICTURE[mix.of[1]]}</G></> : PICTURE[id as Base]}
    </Svg>
  );
};
export const Flame = ({ size = 22 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M12 1.500c1 4 7 6.5 7 13a7 7 0 0 1-14 0c0-3 1.5-4.5 2.5-6.5.6 1.3 1.2 2 2.2 2.500C9.5 7 10 4 12 1.500z" fill="#FF6A13" stroke={INK} strokeWidth={2} strokeLinejoin="round" /><Path d="M12 12c.6 2 3 2.8 3 5.200a3 3 0 0 1-6 0C9 15 11.4 14.2 12 12z" fill={SUN} /></Svg>
);

type Pop = { n: number; x: number; y: number; text: string; color: string; size: number };
export type PopsRef = { show: (x: number, y: number, text: string, color: string, size: number) => void };
const POOL = 14;
/** The flying numbers. They live apart from the game's screen, so a storm of them redraws nothing else. */
export const Pops = forwardRef<PopsRef>((_, ref) => {
  const [list, setList] = useState<(Pop | null)[]>(() => Array(POOL).fill(null));
  const fly = useRef(Array.from({ length: POOL }, () => new Animated.Value(1))).current, turn = useRef(0);
  useImperativeHandle(ref, () => ({
    show(x, y, text, color, size) {
      const i = turn.current++ % POOL, n = turn.current;
      setList((l) => l.map((p, k) => (k === i ? { n, x, y, text, color, size } : p)));
      fly[i].setValue(0);
      Animated.timing(fly[i], { toValue: 1, duration: 720, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }).start();
    },
  }), []);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {list.map((p, i) => p && (
        <Animated.View key={i} style={[u.pop, { left: p.x - 110, top: p.y - p.size, opacity: fly[i].interpolate({ inputRange: [0, 0.65, 1], outputRange: [1, 1, 0] }), transform: [{ translateY: fly[i].interpolate({ inputRange: [0, 1], outputRange: [0, -64] }) }, { scale: fly[i].interpolate({ inputRange: [0, 0.16, 0.3, 1], outputRange: [0.4, 1.35, 1, 0.9] }) }] }]}>
          <Text aria-hidden style={[u.popEdge, { fontSize: p.size, lineHeight: p.size * 1.25 }]}>{p.text}</Text>
          <Text style={[u.popText, { fontSize: p.size, lineHeight: p.size * 1.25, color: p.color }]}>{p.text}</Text>
        </Animated.View>
      ))}
    </View>
  );
});

const u = StyleSheet.create({
  btn: { height: 60, borderRadius: 20, borderWidth: 4, borderBottomWidth: 8, borderColor: INK, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  small: { height: 48, borderRadius: 16, borderWidth: 3, borderBottomWidth: 6, paddingHorizontal: 12 },
  btnText: { ...font, color: '#fff', fontSize: 24, flexShrink: 1 },
  pop: { position: 'absolute', width: 220, alignItems: 'center' },
  popEdge: { ...font, position: 'absolute', top: 3, color: INK },
  popText: { ...font, textShadowColor: INK, textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 } },
});
