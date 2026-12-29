import { useState, type FormEvent } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Button, Card, Choice, Dialog, Empty, Field, Head, IconButton, Switch, Tag, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { birr, plural } from '../../../../packages/mobile/format';
import { dayText } from '../../../../packages/mobile/time';
import { getPromos, savePromo, type Promo, type PromoForm } from '../lib/data';
import { useSave } from '../lib/useSave';

// Ethiopia is three hours ahead of UTC all year; a day starts and ends there
const dayOf = (iso: string | null, end = false) => (iso ? new Date(new Date(iso).getTime() + 3 * 3600000 - (end ? 1 : 0)).toISOString().slice(0, 10) : '');
const startOf = (day: string) => (day ? `${day}T00:00:00+03:00` : null);
const endOf = (day: string) => (day ? new Date(new Date(`${day}T00:00:00+03:00`).getTime() + 86400000).toISOString() : null);
const worth = (p: Promo) => (p.percent ? `${p.percent}% off${p.max_discount ? `, at most ${birr(p.max_discount)}` : ''}` : `${birr(p.amount)} off`);

function Edit({ promo, onClose, onSaved }: { promo?: Promo; onClose: () => void; onSaved: () => unknown }) {
  const { busy, save } = useSave();
  const [kind, setKind] = useState<'percent' | 'amount'>(promo?.amount ? 'amount' : 'percent');
  const [active, setActive] = useState(promo?.active ?? true);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { worth: value, first, last, ...form } = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const code = promo?.code ?? form.code!.trim().toUpperCase();
    const body = { ...form, code, percent: null, amount: null, [kind]: value, active, starts_at: startOf(first!), ends_at: endOf(last!) } as unknown as PromoForm;
    if (await save(() => savePromo(body, !promo), `${code} is saved`)) { await onSaved(); onClose(); }
  };
  return (
    <Dialog title={promo ? promo.code : 'New promo code'} onClose={onClose}>
      <form className="stack" style={{ gap: 15 }} onSubmit={submit}>
        {!promo && <Field label="Code" hint="3 to 20 letters and numbers, such as LUNCH20"><input name="code" required minLength={3} maxLength={20} pattern="[A-Za-z0-9]+" autoCapitalize="characters" /></Field>}
        <div><Choice label="Kind of discount" value={kind} onChange={setKind} options={[['percent', 'Percent'], ['amount', 'Birr']]} /></div>
        <div className="fields" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <Field label={kind === 'percent' ? 'Percent off' : 'Birr off'}><input key={kind} name="worth" type="number" required min={1} max={kind === 'percent' ? 90 : 100000} step={kind === 'percent' ? 1 : 0.01} defaultValue={(kind === 'percent' ? promo?.percent : promo?.amount) ?? ''} /></Field>
          <Field label="At most, in birr"><input name="max_discount" type="number" min={1} step={0.01} disabled={kind === 'amount'} placeholder="No limit" defaultValue={promo?.max_discount ?? ''} /></Field>
          <Field label="Smallest order, in birr"><input name="min_order" type="number" min={0} step={0.01} defaultValue={Number(promo?.min_order ?? 0)} /></Field>
          <Field label="Times per customer"><input name="per_customer" type="number" required min={1} defaultValue={promo?.per_customer ?? 1} /></Field>
          <Field label="Times in total"><input name="max_uses" type="number" min={1} placeholder="No limit" defaultValue={promo?.max_uses ?? ''} /></Field>
          <span />
          <Field label="First day"><input name="first" type="date" defaultValue={dayOf(promo?.starts_at ?? null)} /></Field>
          <Field label="Last day"><input name="last" type="date" defaultValue={dayOf(promo?.ends_at ?? null, true)} /></Field>
        </div>
        <Switch label="Code can be used" on={active} words={['Can be used', 'Switched off']} onChange={setActive} />
        <small>You pay for the discount. The restaurant and the rider get the same as always.</small>
        <div className="actions"><Button type="submit" busy={busy}>Save</Button></div>
      </form>
    </Dialog>
  );
}

export default function PromosPage() {
  const { data: promos, error, reload } = useLoad(getPromos);
  const [editing, setEditing] = useState<Promo | 'new'>();
  return (
    <>
      <Head title="Promotions" text="Codes customers can type in at the checkout"><Button icon={Plus} onClick={() => setEditing('new')}>New promo code</Button></Head>
      {!promos ? <Waiting error={error} retry={reload} /> : (
        <Card>
          {promos.length === 0 && <Empty title="No promo codes yet" text="A code can bring new customers, or regulars back." />}
          <ul className="list">
            {promos.map((p) => (
              <li key={p.code} className="row" style={{ flexWrap: 'wrap' }}>
                <div className="grow" style={{ minWidth: 220 }}><b style={{ fontSize: 18 }}>{p.code}</b><br /><small>{[worth(p), Number(p.min_order) > 0 && `from ${birr(p.min_order)}`, p.ends_at && `until ${dayText(new Date(new Date(p.ends_at).getTime() - 1))}`].filter(Boolean).join(', ')}</small></div>
                <span style={{ textAlign: 'right' }}><b>{plural(p.uses, 'order')}{p.max_uses ? ` of ${p.max_uses}` : ''}</b><br /><small>{birr(p.given)} given</small></span>
                <Tag tone={p.active && !p.ended ? 'good' : 'quiet'}>{!p.active ? 'Off' : p.ended ? 'Ended' : 'On'}</Tag>
                <IconButton label={`Edit ${p.code}`} icon={Pencil} onClick={() => setEditing(p)} />
              </li>
            ))}
          </ul>
        </Card>
      )}
      {editing && <Edit promo={editing === 'new' ? undefined : editing} onClose={() => setEditing(undefined)} onSaved={reload} />}
    </>
  );
}
