import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Button, Dialog, Field, Photo, Tag } from '@shared/ui';
import { birr } from '../../../../packages/mobile/format';
import { missingGroups, pressChoice, priceOf, type OptionGroup } from '../../../../packages/mobile/cartLines';
import { useCart, type CartPlace } from '../lib/cart';
import type { Dish } from '../lib/data';
import { Rated } from './cards';

export const Count = ({ value, name, min = 0, onChange }: { value: number; name: string; min?: number; onChange: (n: number) => void }) => (
  <span className="count"><button type="button" aria-label={`One ${name} less`} disabled={value <= min} onClick={() => onChange(value - 1)}><Minus size={18} aria-hidden /></button><b aria-live="polite">{value}</b><button type="button" aria-label={`One ${name} more`} disabled={value >= 99} onClick={() => onChange(value + 1)}><Plus size={18} aria-hidden /></button></span>
);

const Options = ({ group: g, chosen, missing, onChange }: { group: OptionGroup; chosen: string[]; missing: boolean; onChange: (c: string[]) => void }) => {
  const full = g.max > 1 && g.choices.filter((c) => chosen.includes(c.id)).length >= g.max;
  return (
    <fieldset className="pick">
      <legend>{g.name}{missing ? <Tag tone="bad">Choose one</Tag> : <small>{g.required ? 'Choose one' : g.max === 1 ? 'If you like' : `Up to ${g.max}`}</small>}</legend>
      {g.choices.map((c) => (
        <label key={c.id}><input type={g.max === 1 ? 'radio' : 'checkbox'} name={g.id} checked={chosen.includes(c.id)} disabled={!c.available || (full && !chosen.includes(c.id))} onClick={() => { if (g.max === 1 && !g.required && chosen.includes(c.id)) onChange(pressChoice(g, chosen, c.id)); }} onChange={() => onChange(pressChoice(g, chosen, c.id))} /><span>{c.name}</span><small>{!c.available ? 'Sold out' : c.price ? `+${birr(c.price)}` : ''}</small></label>
      ))}
    </fieldset>
  );
};

export function DishDialog({ dish, place, open, onClose }: { dish: Dish; place: CartPlace; open: boolean; onClose: () => void }) {
  const cart = useCart();
  const [choices, setChoices] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [tried, setTried] = useState(false);
  const missing = missingGroups(dish, choices);
  const add = () => { setTried(true); if (!missing.length) cart.add(place, [{ dish, choices, note, quantity }], onClose); };
  return (
    <Dialog title={dish.name} onClose={onClose}>
      <Photo image={dish.image} alt={dish.name} width="100%" height={250} style={{ borderRadius: 16 }} />
      <div className="row"><b className="grow" style={{ fontSize: 22 }}>{birr(dish.price)}</b><Rated rating={dish.rating} count={dish.rating_count} /></div>
      {dish.description && <p>{dish.description}</p>}
      {dish.options.map((g) => <Options key={g.id} group={g} chosen={choices} missing={tried && missing.includes(g)} onChange={setChoices} />)}
      <Field label="Anything for the kitchen?"><input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="No onions, please" /></Field>
      <div className="row"><Count value={quantity} name={dish.name} min={1} onChange={setQuantity} /><Button big style={{ flex: 1 }} disabled={!open} onClick={add}>{open ? `Add for ${birr(priceOf(dish, choices) * quantity)}` : 'Closed now'}</Button></div>
    </Dialog>
  );
}
