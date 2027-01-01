import { useState, type FormEvent } from 'react';
import { Button, Card, Field, Head, Switch, Tag, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { birr } from '../../../../packages/mobile/format';
import { getAiUsage, getSettings, saveSettings, type Settings } from '../lib/data';
import { useSave } from '../lib/useSave';

const EXAMPLE = 500;

function Form({ settings }: { settings: Settings }) {
  const { busy, save } = useSave();
  const [form, setForm] = useState(settings);
  const number = (key: Exclude<keyof Settings, 'cash_enabled'>, label: string, hint: string, max = 100000) => (
    <Field label={label} hint={hint}><input type="number" required min={0} max={max} step={0.01} value={Number.isNaN(form[key]) ? '' : form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.valueAsNumber })} /></Field>
  );
  const commission = (EXAMPLE * (form.commission_percent || 0)) / 100;
  const keep = commission + (form.customer_fee || 0) - (form.rider_fee || 0);
  const submit = (event: FormEvent) => { event.preventDefault(); void save(() => saveSettings(form), 'Saved. New orders follow these rules.'); };
  return (
    <form className="grid" onSubmit={submit}>
      <Card title="Fees" className="c8">
        <div className="stack" style={{ gap: 18 }}>
          <div className="fields">
            {number('commission_percent', 'Commission, in percent', 'What you keep of the food price', 50)}
            {number('customer_fee', 'Delivery, paid by the customer, in birr', 'Added to every order. 0 means free delivery', 10000)}
            {number('rider_fee', 'Pay for the rider, in birr', 'For every delivery', 10000)}
            {number('min_order', 'Smallest order, in birr', '0 means there is none')}
          </div>
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
            <Switch label="Customers can pay in cash" on={form.cash_enabled} words={['Customers can pay in cash', 'Only online payment']} onChange={(cash_enabled) => setForm({ ...form, cash_enabled })} />
            <p className="small" style={{ margin: '4px 0 12px' }}>The rider collects the money, and you record under Money when they hand it in. A customer can have one cash order at a time.</p>
            {form.cash_enabled && <div className="fields">{number('cash_limit', 'Largest cash order, in birr', 'Bigger orders are paid online')}</div>}
          </div>
          <div><Button type="submit" busy={busy}>Save settings</Button></div>
        </div>
      </Card>
      <Card title={`An order with ${birr(EXAMPLE)} of food`} className="c4">
        <ul className="list">
          <li className="row"><span className="grow">The customer pays</span><b>{birr(EXAMPLE + (form.customer_fee || 0))}</b></li>
          <li className="row"><span className="grow">The restaurant gets</span><b>{birr(EXAMPLE - commission)}</b></li>
          <li className="row"><span className="grow">The rider gets</span><b>{birr(form.rider_fee || 0)}</b></li>
          <li className="row"><b className="grow">{keep < 0 ? 'It costs you' : 'You keep'}</b><b style={{ fontSize: 20, color: keep < 0 ? 'var(--danger)' : undefined }}>{birr(Math.abs(keep))}</b></li>
        </ul>
      </Card>
    </form>
  );
}

/** What the assistants cost is decided here and at the provider, so the office must see it */
function Ai() {
  const { data } = useLoad(getAiUsage);
  if (!data) return null;
  const share = Math.min(100, Math.round((data.tokens_today / data.daily_tokens) * 100));
  return (
    <div style={{ marginTop: 20 }}><Card title="AI assistants" side={data.on ? <Tag tone="good">On, {data.model}</Tag> : <Tag>Off</Tag>}>
      {data.on ? (
        <div className="stack" style={{ gap: 10 }}>
          <span className="meter" role="img" aria-label={`${share}% of today's limit used`}><i style={{ width: `${share}%` }} /></span>
          <p className="small">{data.questions_today} questions today, {share}% of the daily limit. In 30 days: {Math.round(data.input_30_days / 1000).toLocaleString('en')} thousand tokens read, {Math.round(data.output_30_days / 1000).toLocaleString('en')} thousand written.</p>
        </div>
      ) : <p>The assistants answer by fixed rules and cost nothing. To use AI, set ANTHROPIC_API_KEY on the server. <br /><small>The key never goes into a browser or phone.</small></p>}
    </Card></div>
  );
}

export default function SettingsPage() {
  const { data, error, reload } = useLoad(getSettings);
  return <><Head title="Settings" text="Changes count for new orders. Orders that exist keep their prices." />{data ? <Form settings={data} /> : <Waiting error={error} retry={reload} />}<Ai /></>;
}
