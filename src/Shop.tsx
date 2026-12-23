import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Suit } from './raccoon';
import { ALL, COSTUMES, SKIP, VIDEO_COINS, owns, type Costume, type Save } from './save';
import { Btn, Coin, CoonFace, Film, HOT, INK, SUN, font } from './ui';

export type Sale = { name: string; usd: string; what: string; give: () => void };
export const SHOP_H = 436;

type Props = { save: Save; tried: Suit; bottom: number; onTry: (id: Suit) => void; onTake: (c: Costume) => void; onVideo: () => void; onAll: () => void; onSkip: () => void };
export function ShopSheet({ save, tried, bottom, onTry, onTake, onVideo, onAll, onSkip }: Props) {
  const now = COSTUMES.find((c) => c.id === tried)!, mine = owns(save, tried), price = now.price;
  const short = !mine && price && 'coins' in price && save.coins < price.coins;
  return (
    <View style={[s.sheet, { height: SHOP_H + bottom, paddingBottom: bottom + 10 }]}>
      <View style={s.deal}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={s.name}>{now.name}</Text>
        {mine && save.suit === tried ? <View style={s.worn}><Text style={s.wornText}>WEARING</Text></View>
          : short ? <Btn small dark label={`+${VIDEO_COINS}`} name="Watch a video for coins" color={SUN} icon={<><Film /><Coin /></>} onPress={onVideo} style={s.take} />
          : <Btn small dark={!mine && !!price && 'coins' in price} label={mine ? 'WEAR IT' : price && 'usd' in price ? price.usd : `${price?.coins}`} name={mine ? 'Wear it' : `Buy ${now.name}`} color={mine ? '#16C95F' : price && 'usd' in price ? HOT : SUN} icon={!mine && price && 'coins' in price ? <Coin /> : undefined} onPress={() => onTake(now)} style={s.take} />}
      </View>
      <View style={s.grid}>
        {COSTUMES.map((c) => (
          <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={c.name} onPress={() => onTry(c.id)} style={({ pressed }) => [s.cell, owns(save, c.id) && s.have, tried === c.id && s.on, pressed && { transform: [{ scale: 0.95 }] }]}>
            <CoonFace suit={c.id} size={54} />
            <View style={s.line}>
              {owns(save, c.id) ? <Text style={[s.tag, { color: '#0B9C48' }]}>{save.suit === c.id ? 'ON' : 'YOURS'}</Text>
                : c.price && 'coins' in c.price ? <><Coin size={15} /><Text style={s.tag}>{c.price.coins}</Text></> : <Text style={[s.tag, { color: '#E0146C' }]}>{c.price?.usd}</Text>}
            </View>
          </Pressable>
        ))}
      </View>
      <Offer title={ALL.name} text="All costumes, no videos" usd={ALL.usd} color="#5B2BFF" have={save.all} onPress={onAll} />
      <View style={s.pair}>
        <Btn small dark label={`+${VIDEO_COINS}`} name="Watch a video for coins" color={SUN} icon={<><Film /><Coin /></>} onPress={onVideo} style={{ flex: 1 }} />
        {!save.all && !save.skip && <Btn small label={`NO VIDEOS ${SKIP.usd}`} color="#1782FF" onPress={onSkip} style={{ flex: 1.25 }} />}
      </View>
    </View>
  );
}

const Offer = ({ title, text, usd, color, have, onPress }: { title: string; text: string; usd: string; color: string; have: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={have ? `${title}, yours` : `Buy ${title}`} disabled={have} onPress={onPress} style={({ pressed }) => [s.offer, { backgroundColor: color }, pressed && { transform: [{ scale: 0.98 }] }]}>
    <View style={{ flexDirection: 'row' }}>{(['king'] as const).map((x, i) => <View key={x} style={{ marginLeft: i ? -16 : 0 }}><CoonFace suit={x} size={42} /></View>)}</View>
    <View style={{ flex: 1 }}><Text numberOfLines={1} adjustsFontSizeToFit style={s.offerTitle}>{title}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={s.offerText}>{text}</Text></View>
    <View style={s.offerPrice}><Text style={{ ...font, fontSize: 16 }}>{have ? 'YOURS' : usd}</Text></View>
  </Pressable>
);

/** Test builds have no store behind them, and the player is told so before tapping. */
export function SaleBox({ sale, onNo }: { sale: Sale; onNo: () => void }) {
  return (
    <View style={s.veil}>
      <View style={s.box}>
        <Text style={s.boxTitle}>{sale.name}</Text>
        <Text style={s.boxPrice}>{sale.usd}</Text>
        <Text style={s.boxText}>{sale.what}</Text>
        <Text style={s.boxNote}>Free while we test. You won't be charged.</Text>
        <Btn label="GET IT" color={HOT} onPress={sale.give} style={{ alignSelf: 'stretch' }} />
        <Pressable accessibilityRole="button" onPress={onNo} hitSlop={8}><Text style={s.no}>Not now</Text></Pressable>
      </View>
    </View>
  );
}

const AD_S = 3;
/** Holds the place of a real ad, so the trial shows how often the game would stop for one. */
export function AdBreak({ reward, onDone }: { reward: string; onDone: () => void }) {
  const [left, setLeft] = useState(AD_S);
  useEffect(() => {
    const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={[s.veil, { backgroundColor: INK }]}>
      <Film size={96} color={SUN} />
      <Text style={[s.boxTitle, { color: '#fff', marginTop: 14 }]}>Ad break</Text>
      <Text style={[s.boxText, { color: '#C9BFF5' }]}>A real ad will play here later.</Text>
      <Text style={[s.boxText, { color: SUN, fontSize: 19 }]}>{reward}</Text>
      <View style={{ height: 74, justifyContent: 'center' }}>
        {left ? <Text style={[s.boxPrice, { color: '#fff' }]}>{left}</Text> : <Btn label="TAKE IT" onPress={onDone} style={{ minWidth: 200 }} />}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 4, borderBottomWidth: 0, borderColor: INK, padding: 12, gap: 9 },
  deal: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50 },
  name: { ...font, flex: 1, fontSize: 22 },
  take: { minWidth: 136 },
  worn: { height: 44, minWidth: 136, borderRadius: 14, backgroundColor: '#DDF9E8', alignItems: 'center', justifyContent: 'center' },
  wornText: { ...font, fontSize: 16, color: '#0B9C48' },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignContent: 'space-between' },
  cell: { width: '23.6%', height: 98, borderRadius: 18, borderWidth: 3, borderColor: '#D9D0F7', backgroundColor: '#F3EFFF', alignItems: 'center', justifyContent: 'center', gap: 4 },
  have: { backgroundColor: '#E4FBEE' },
  on: { borderColor: HOT, backgroundColor: '#FFE6F1' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  tag: { ...font, fontSize: 13 },
  offer: { height: 62, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 18, borderWidth: 3, borderColor: INK, paddingHorizontal: 10 },
  offerTitle: { ...font, color: '#fff', fontSize: 14 },
  offerText: { ...font, color: '#D9CFFF', fontSize: 10 },
  offerPrice: { backgroundColor: SUN, borderRadius: 12, borderWidth: 3, borderColor: INK, paddingHorizontal: 9, height: 36, justifyContent: 'center' },
  pair: { flexDirection: 'row', gap: 8 },
  veil: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(27,15,69,0.8)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  box: { alignSelf: 'stretch', backgroundColor: '#fff', borderRadius: 28, borderWidth: 4, borderColor: INK, padding: 20, alignItems: 'center', gap: 8 },
  boxTitle: { ...font, fontSize: 26, textAlign: 'center' },
  boxPrice: { ...font, fontSize: 42, color: HOT },
  boxText: { ...font, fontSize: 15, color: '#64599A', textAlign: 'center' },
  boxNote: { ...font, fontSize: 14, color: '#0B9C48', textAlign: 'center', marginBottom: 6 },
  no: { ...font, fontSize: 16, color: '#64599A', paddingVertical: 8 },
});
