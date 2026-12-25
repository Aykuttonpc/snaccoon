import { Text, View } from 'react-native';
import type { Suit } from './raccoon';
import { COSTUMES } from './save';
import { skuOf } from './store';
import { Btn, CoonFace, HOT, font } from './ui';
import type { Till } from './useTill';

/** One line on the result card: a free game in a new costume, or a way to keep the one just worn. */
export function Offer({ suit, keep, till, onTry }: { suit: Suit; keep: boolean; till: Till; onTry: () => void }) {
  const c = COSTUMES.find((x) => x.id === suit)!, usd = c.price && 'usd' in c.price ? c.price.usd : '';
  return (
    <View style={{ alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 8, height: 62, borderRadius: 18, paddingHorizontal: 8, backgroundColor: '#fff' }}>
      <CoonFace suit={suit} size={46} />
      <View style={{ flex: 1 }}><Text numberOfLines={1} adjustsFontSizeToFit style={{ ...font, fontSize: 16 }}>{keep ? `Keep ${c.name}?` : c.name}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ ...font, fontSize: 11, color: '#64599A' }}>{till.note || (keep ? 'Yours forever.' : 'One game, free')}</Text></View>
      <Btn small label={keep ? (till.busy ? '...' : till.price(skuOf(suit), usd)) : 'TRY IT'} name={keep ? `Buy ${c.name}` : `Try ${c.name}`} color={keep ? HOT : '#5B2BFF'} onPress={() => { if (!keep) onTry(); else if (!till.busy) till.pay(skuOf(suit)); }} style={{ width: 104 }} />
    </View>
  );
}
