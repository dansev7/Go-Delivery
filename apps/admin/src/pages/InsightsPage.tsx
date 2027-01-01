import { useState } from 'react';
import { MessageCircleQuestion } from 'lucide-react';
import { Assistant } from '@shared/Assistant';
import { Points, SourceTag } from '@shared/insights';
import { Button, Card, Choice, Dialog, Empty, Head, Tag, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { plural } from '../../../../packages/mobile/format';
import { getInsights, getSummary } from '../lib/data';

const WHO: Record<string, string> = { customer: 'Customers', restaurant: 'Restaurants', office: 'The office', unknown: 'Unknown' };
const share = (part: number, all: number) => (all ? Math.round((part / all) * 100) : 0);

export default function InsightsPage() {
  const [days, setDays] = useState(30);
  const [asking, setAsking] = useState(false);
  const { data, error, reload } = useLoad(() => getInsights(days), days);
  const { data: summary, error: summaryError } = useLoad(() => getSummary(days), days);
  const longest = Math.max(1, ...(data?.steps ?? []).map((s) => Math.max(s.minutes, s.aim)));
  return (
    <>
      <Head title="Insights" text="Unusual days, slow steps and who needs a call">
        <Choice label="Period" value={days} onChange={setDays} options={[[7, '7 days'], [30, '30 days'], [90, '90 days']]} />
        <Button kind="accent" icon={MessageCircleQuestion} onClick={() => setAsking(true)}>Ask about the platform</Button>
      </Head>
      {!data ? <Waiting error={error} retry={reload} /> : (
        <div className="grid">
          <Card title="In short" className="c7" side={summary && <SourceTag source={summary.source} />}>
            {summary ? <Points points={summary.points} /> : summaryError ? <p role="alert" className="problem">{summaryError}</p> : <div className="stack" role="status" aria-label="Loading" style={{ gap: 12 }}>{[96, 88, 92].map((w) => <span key={w} className="bone" style={{ height: 34, width: `${w}%` }} />)}</div>}
          </Card>
          <Card title="Unusual days" className="c5">
            {data.odd_days.length === 0 ? <Empty title="Nothing unusual" text="The last seven days look like the weeks before." />
              : <ul className="list">{data.odd_days.slice(0, 5).map((o) => <li key={o.text}>{o.text}</li>)}</ul>}
          </Card>
          <Card title="From order to door" className="c7" side={data.delivered > 0 && <Tag tone={share(data.late, data.delivered) > 20 ? 'bad' : 'good'}>{100 - share(data.late, data.delivered)}% on time</Tag>}>
            {data.steps.length === 0 ? <Empty title="No deliveries in this period" /> : (
              <ul className="list">{data.steps.map((s) => (
                <li key={s.key}>
                  <div className="row"><span className="grow">{s.name}</span>{s.key === data.slowest && <Tag tone="soon">Slowest step</Tag>}<b>{s.minutes} min</b></div>
                  <span className="meter" style={{ marginTop: 7, position: 'relative' }}><i style={{ width: `${(s.minutes / longest) * 100}%`, background: s.minutes > s.aim ? 'var(--warning)' : undefined }} /></span>
                  <small>{s.minutes > s.aim ? `${s.minutes - s.aim} minutes over the aim of ${s.aim}` : `Within the aim of ${s.aim} minutes`}</small>
                </li>
              ))}</ul>
            )}
          </Card>
          <Card title="Cancelled orders" className="c5" side={<b>{data.cancellations.total}</b>}>
            {data.cancellations.total === 0 ? <Empty title="None in this period" /> : (
              <ul className="list">
                {data.cancellations.by.map((c) => <li key={c.name} className="row"><span className="grow">{WHO[c.name] ?? c.name}</span><b>{c.orders}</b></li>)}
                {data.cancellations.reasons.map((r) => <li key={r.name} className="row"><small className="grow">“{r.name}”</small><small>{r.orders}</small></li>)}
              </ul>
            )}
          </Card>
          <Card title="Restaurants to call" className="c6">
            {data.needs_attention.length === 0 ? <Empty title="All restaurants keep up" /> : (
              <ul className="list">{data.needs_attention.map((r) => (
                <li key={r.name}><b>{r.name}</b><br /><small>{[r.cancelled > 0 && `${r.cancelled} of ${r.orders + r.cancelled} cancelled`, r.late > 0 && `${r.late} of ${r.delivered} late`, r.accept_minutes !== null && `answers in ${r.accept_minutes} min`].filter(Boolean).join(', ')}</small></li>
              ))}</ul>
            )}
          </Card>
          <Card title="Riders" className="c6">
            {data.riders.length === 0 ? <Empty title="No deliveries in this period" /> : (
              <ul className="list">{data.riders.slice(0, 6).map((r) => <li key={r.name} className="row"><div className="grow"><b>{r.name}</b><br /><small>{plural(r.delivered, 'delivery', 'deliveries')}{r.ride_minutes !== null && `, ${r.ride_minutes} min on the road`}</small></div><Tag tone={share(r.late, r.delivered) > 30 ? 'soon' : 'good'}>{100 - share(r.late, r.delivered)}% on time</Tag></li>)}</ul>
            )}
          </Card>
        </div>
      )}
      {asking && (
        <Dialog title="Ask about the platform" onClose={() => setAsking(false)}>
          <Assistant url="/assistant/office" hello="I can look at days, money, restaurants, riders, delivery steps and cancellations. I cannot change anything, and I see no customer details." starters={['Was anything unusual this week?', 'Which step is the slowest?', 'Why are orders cancelled?']} placeholder="How much did we keep this month?" />
        </Dialog>
      )}
    </>
  );
}
