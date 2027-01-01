import { useState } from 'react';
import { Banknote, Download } from 'lucide-react';
import { Button, Card, Choice, Confirm, Empty, Fact, Head, Tag, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { birr, plural } from '../../../../packages/mobile/format';
import { getMoney, receiveCash, refundPayment, type Money } from '../lib/data';
import { useSave } from '../lib/useSave';

/** A file that opens in Excel. Cells that would run as a formula are made harmless. */
const download = (name: string, rows: (string | number)[][]) => {
  const cell = (value: string | number) => `"${String(value).replace(/^([=+\-@\t\r])/, "'$1").replaceAll('"', '""')}"`;
  const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
};

export default function MoneyPage() {
  const [days, setDays] = useState(7);
  const { data: m, error, reload } = useLoad(() => getMoney(days), days);
  const { save } = useSave();
  const [returning, setReturning] = useState<Money['paid_twice'][number]>();
  const [counting, setCounting] = useState<Money['riders'][number]>();
  const result = m ? Number(m.commission) + Number(m.customer_fees) - Number(m.discounts) - Number(m.for_riders) : 0;
  const parts: [string, string, boolean][] = m ? [['Commission', m.commission, true], ['Delivery paid by customers', m.customer_fees, true], ['Discounts', m.discounts, false], ['Rider pay', m.for_riders, false]] : [];
  return (
    <>
      <Head title="Money" text="Orders count on the day they were placed"><Choice label="Period" value={days} onChange={setDays} options={[[1, 'Today'], [7, '7 days'], [30, '30 days'], [90, '90 days']]} /></Head>
      {!m ? <Waiting error={error} retry={reload} /> : (
        <div className="grid">
          <Fact label="Paid through Chapa" value={birr(Math.round(Number(m.online)))}>{Number(m.refunded) > 0 && <p className="small">{birr(m.refunded)} more was refunded</p>}</Fact>
          <Fact label="Paid in cash" value={birr(Math.round(Number(m.cash)))} />
          <Fact label="For restaurants" value={birr(Math.round(Number(m.for_restaurants)))} />
          <Fact label="Still to refund" value={birr(Math.round(Number(m.to_refund)))}>{Number(m.to_refund) > 0 && <Tag tone="bad">See Orders, Need you</Tag>}</Fact>
          {m.paid_twice.length > 0 && (
            <Card title="Paid twice">
              <ul className="list">
                {m.paid_twice.map((p) => (
                  <li key={p.reference} className="row" style={{ flexWrap: 'wrap' }}>
                    <div className="grow" style={{ minWidth: 200 }}><b>{birr(p.amount)} for order {p.order_id}</b><br /><small>{[p.customer_name, p.customer_phone].filter(Boolean).join(', ')}</small></div>
                    {p.refund_status && p.refund_status !== 'reversed'
                      ? <Tag tone="info">{p.refund_status === 'sending' ? 'Check it in Chapa' : 'Chapa is sending it back'}</Tag>
                      : <Button kind="soft" onClick={() => setReturning(p)}>Refund</Button>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card title="What you keep" className="c4">
            <ul className="list">
              {parts.map(([title, value, plus]) => <li key={title} className="row"><span className="grow">{title}</span><span>{plus || Number(value) === 0 ? '' : '-'}{birr(value)}</span></li>)}
              <li className="row"><b className="grow">{result < 0 ? 'It costs you' : 'You keep'}</b><b style={{ fontSize: 20, color: result < 0 ? 'var(--danger)' : undefined }}>{birr(Math.abs(result))}</b></li>
            </ul>
            {result < 0 && <p className="small" style={{ marginTop: 12 }}>Riders cost more than you earn. Set a commission or a delivery fee under Settings.</p>}
          </Card>
          <Card title="Restaurants" className="c8" side={m.restaurants.length > 0 ? <Button kind="line" icon={Download} onClick={() => download(`restaurants-${days}-days.csv`, [['Restaurant', 'Phone', 'Orders', 'Food (Br)', 'Commission (Br)', 'To pay (Br)'], ...m.restaurants.map((r) => [r.name, r.phone_number ?? '', r.orders, r.food, r.commission, r.payout])])}>Download</Button> : undefined}>
            {m.restaurants.length === 0 ? <Empty title="No orders in this period" /> : (
              <div className="scroll" tabIndex={0} role="region" aria-label="Table, scrolls sideways"><table style={{ minWidth: 520 }}>
                <thead><tr><th>Restaurant</th><th className="num">Orders</th><th className="num">Food</th><th className="num">Commission</th><th className="num">To pay</th></tr></thead>
                <tbody>{m.restaurants.map((r) => <tr key={r.restaurant_id}><td><b>{r.name}</b></td><td className="num">{r.orders}</td><td className="num">{birr(r.food)}</td><td className="num">{birr(r.commission)}</td><td className="num"><b>{birr(r.payout)}</b></td></tr>)}</tbody>
              </table></div>
            )}
          </Card>
          <Card title="Riders" side={m.riders.length > 0 ? <Button kind="line" icon={Download} onClick={() => download(`riders-${days}-days.csv`, [['Rider', 'Phone', 'Deliveries', 'Earned (Br)', 'Cash held (Br)'], ...m.riders.map((r) => [r.name, r.phone_number ?? '', r.deliveries, r.earned, r.cash_held])])}>Download</Button> : undefined}>
            {m.riders.length === 0 && <Empty title="No deliveries in this period" />}
            <ul className="list">
              {m.riders.map((r) => (
                <li key={r.rider_id} className="row" style={{ flexWrap: 'wrap' }}>
                  <div className="grow" style={{ minWidth: 180 }}><b>{r.name}</b><br /><small>{plural(r.deliveries, 'delivery', 'deliveries')}, earned {birr(r.earned)}</small></div>
                  {Number(r.cash_held) > 0 && <><Tag tone="soon" icon={Banknote}>Holds {birr(r.cash_held)}</Tag><Button kind="soft" onClick={() => setCounting(r)}>Cash received</Button></>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
      {returning && <Confirm title={`Refund ${birr(returning.amount)} to ${returning.customer_name}?`} text={`Order ${returning.order_id} was paid twice. The order itself stays as it is.`} action="Refund" onClose={() => setReturning(undefined)} onYes={async () => { await save(() => refundPayment(returning.reference), 'Chapa is sending the money back'); await reload(); setReturning(undefined); }} />}
      {counting && <Confirm title={`Did ${counting.name} hand in ${birr(counting.cash_held)}?`} text="Count the money first. Then the rider starts again from zero." action="Yes, I have it" onClose={() => setCounting(undefined)} onYes={async () => { await save(() => receiveCash(counting.rider_id, Number(counting.cash_held)), `${birr(counting.cash_held)} from ${counting.name} is recorded`); await reload(); setCounting(undefined); }} />}
    </>
  );
}
