import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Suit } from './raccoon';
import { ALL, COSTUMES, owns, type Costume, type Save } from './save';
import { ShopLinks } from './ShopLinks';
import { costumeOf, skuOf } from './store';
import type { Till } from './useTill';
import { Btn, Coin, CoonFace, HOT, INK, SUN, font } from './ui';

export type Sale = { sku: string; name: string; usd: string; what: string };
export const SHOP_H = 388;

type Props = { save: Save; till: Till; tried: Suit; bottom: number; onTry: (id: Suit) => void; onTake: (c: Costume) => void; onAll: () => void };
export function ShopSheet({ save, till, tried, bottom, onTry, onTake, onAll }: Props) {
  const now = COSTUMES.find((c) => c.id === tried)!, mine = owns(save, tried), price = now.price;
  const off = save.all ? 0 : till.off(ALL, COSTUMES.flatMap((c) => (c.price && 'usd' in c.price && !owns(save, c.id) ? [{ sku: skuOf(c.id), usd: c.price.usd }] : [])));
  const short = !mine && price && 'coins' in price && save.coins < price.coins;
  return (
    <View style={[s.sheet, { height: SHOP_H + bottom, paddingBottom: bottom + 10 }]}>
      <View style={s.deal}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={s.name}>{now.name}</Text>
        {mine && save.suit === tried ? <View style={s.worn}><Text style={s.wornText}>WEARING</Text></View>
          : short ? <View style={s.need}><Coin /><Text style={s.needText}>{price.coins - save.coins} MORE</Text></View>
          : <Btn small dark={!mine && !!price && 'coins' in price} label={mine ? 'WEAR IT' : price && 'usd' in price ? till.price(skuOf(tried), price.usd) : `${price?.coins}`} name={mine ? 'Wear it' : `Buy ${now.name}`} color={mine ? '#16C95F' : price && 'usd' in price ? HOT : SUN} icon={!mine && price && 'coins' in price ? <Coin /> : undefined} onPress={() => onTake(now)} style={s.take} />}
      </View>
      <View style={s.grid}>
        {COSTUMES.map((c) => (
          <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={c.name} onPress={() => onTry(c.id)} style={({ pressed }) => [s.cell, owns(save, c.id) && s.have, tried === c.id && s.on, pressed && { transform: [{ scale: 0.95 }] }]}>
            <CoonFace suit={c.id} size={54} />
            <View style={s.line}>
              {owns(save, c.id) ? <Text style={[s.tag, { color: '#0B9C48' }]}>{save.suit === c.id ? 'ON' : 'YOURS'}</Text>
                : c.price && 'coins' in c.price ? <><Coin size={15} /><Text style={s.tag}>{c.price.coins}</Text></> : <Text numberOfLines={1} adjustsFontSizeToFit style={[s.tag, { color: '#E0146C' }]}>{c.price && till.price(skuOf(c.id), c.price.usd)}</Text>}
            </View>
          </Pressable>
        ))}
      </View>
      <Offer title={ALL.name} text={ALL.what} usd={till.price(ALL.sku, ALL.usd)} color="#5B2BFF" have={save.all} off={off} onPress={onAll} />
      <ShopLinks till={till} color="#64599A" />
    </View>
  );
}

const Offer = ({ title, text, usd, color, have, off, onPress }: { title: string; text: string; usd: string; color: string; have: boolean; off: number; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={have ? `${title}, yours` : `Buy ${title}`} disabled={have} onPress={onPress} style={({ pressed }) => [s.offer, { backgroundColor: color }, pressed && { transform: [{ scale: 0.98 }] }]}>
    <View style={{ flexDirection: 'row' }}>{(['king'] as const).map((x, i) => <View key={x} style={{ marginLeft: i ? -16 : 0 }}><CoonFace suit={x} size={42} /></View>)}</View>
    <View style={{ flex: 1 }}><Text numberOfLines={1} adjustsFontSizeToFit style={s.offerTitle}>{title}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={s.offerText}>{text}</Text></View>
    <View style={s.offerPrice}><Text style={{ ...font, fontSize: 16 }}>{have ? 'YOURS' : usd}</Text></View>
    {off > 0 && <View style={{ position: 'absolute', right: 6, top: -12, transform: [{ rotate: '4deg' }], backgroundColor: HOT, borderRadius: 9, paddingHorizontal: 7, paddingVertical: 2 }}><Text style={{ ...font, fontSize: 11, color: '#fff' }}>{`SAVE ${off}%`}</Text></View>}
  </Pressable>
);

export function SaleBox({ sale, till, onNo }: { sale: Sale; till: Till; onNo: () => void }) {
  return (
    <View style={s.veil}>
      <View style={s.box}>
        <CoonFace suit={costumeOf(sale.sku) ?? 'king'} size={96} />
        <Text style={s.boxTitle}>{sale.name}</Text>
        <Text style={s.boxText}>{sale.what}</Text>
        <Btn label={till.busy ? 'ONE SECOND...' : `BUY ${till.price(sale.sku, sale.usd)}`} color={HOT} onPress={() => till.pay(sale.sku)} style={{ alignSelf: 'stretch', marginTop: 8 }} />
        {till.note !== '' && <Text style={s.boxNote}>{till.note}</Text>}
        <Pressable accessibilityRole="button" onPress={onNo} hitSlop={8}><Text style={s.no}>Not now</Text></Pressable>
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
  need: { height: 44, minWidth: 136, borderRadius: 14, backgroundColor: '#FFF1C2', flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  needText: { ...font, fontSize: 15 },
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
  veil: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(27,15,69,0.8)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  box: { alignSelf: 'stretch', backgroundColor: '#fff', borderRadius: 28, borderWidth: 4, borderColor: INK, padding: 20, alignItems: 'center', gap: 8 },
  boxTitle: { ...font, fontSize: 26, textAlign: 'center' },
  boxText: { ...font, fontSize: 15, color: '#64599A', textAlign: 'center' },
  boxNote: { ...font, fontSize: 13, color: '#64599A', textAlign: 'center' },
  no: { ...font, fontSize: 16, color: '#64599A', paddingVertical: 8 },
});
