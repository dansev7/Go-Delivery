// Pictures and words for figures that were calculated on the server
import { CheckCircle2, Info, Lightbulb } from 'lucide-react';
import { clockText, partOfDay } from '../mobile/time';
import { Tag } from './ui';

export type Point = { kind: 'good' | 'act' | 'note'; text: string };
export type Source = 'ai' | 'built-in';
const ICONS = { good: CheckCircle2, act: Lightbulb, note: Info };
const KINDS = { good: 'Good news', act: 'To do', note: 'Good to know' };

/** Says who wrote a text: nobody should take one for the other */
export const SourceTag = ({ source }: { source: Source }) => (source === 'ai' ? <Tag tone="cook">Written by AI from your figures</Tag> : <Tag>Written by fixed rules</Tag>);
export const Points = ({ points }: { points: Point[] }) => (
  <ul className="points">{points.map((p) => { const I = ICONS[p.kind]; return <li key={p.text}><span className={p.kind} role="img" aria-label={KINDS[p.kind]}><I size={19} aria-hidden /></span><p>{p.text}</p></li>; })}</ul>
);

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export type ForecastDay = { date: string; expected: number; low: number; high: number };
export function ForecastChart({ days }: { days: ForecastDay[] }) {
  const most = Math.max(1, ...days.map((d) => d.high)) * 1.18; // room for the number
  const at = (n: number) => `${(n / most) * 100}%`;
  return (
    <ul className="expect" aria-label="Expected orders for the next seven days">
      {days.map((d, i) => {
        const name = i === 0 ? 'Today' : DAYS[new Date(`${d.date}T12:00:00`).getDay()];
        return (
          <li key={d.date} aria-label={`${name}: about ${d.expected} orders, between ${d.low} and ${d.high}`}>
            <span className="plot" aria-hidden><span className="bar" style={{ height: at(d.expected) }} /><span className="range" style={{ bottom: at(d.low), height: at(d.high - d.low) }} /><b style={{ bottom: `calc(${at(d.high)} + 4px)` }}>{d.expected}</b></span>
            <span aria-hidden>{name}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function HeatMap({ hours }: { hours: { weekday: number; hour: number; orders: number }[] }) {
  const used = hours.map((h) => h.hour);
  const [from, to] = used.length ? [Math.min(...used), Math.max(...used)] : [9, 21];
  const list = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const most = Math.max(1, ...hours.map((h) => h.orders));
  const label = (h: number) => `${clockText(h * 60).split(':')[0]} ${partOfDay(h * 60)}`;
  return (
    <div className="scroll" tabIndex={0} role="region" aria-label="Table, scrolls sideways">
      <div className="heat" style={{ '--hours': list.length } as React.CSSProperties} role="table" aria-label="Orders by weekday and hour">
        <div className="tops" role="row"><span role="columnheader" /> {list.map((h, i) => <span key={h} role="columnheader">{i % 2 === 0 || list.length < 9 ? label(h) : ''}</span>)}</div>
        {[1, 2, 3, 4, 5, 6, 0].map((day) => (
          <div key={day} role="row"><span role="rowheader">{DAYS[day]}</span>{list.map((h) => { const n = hours.find((x) => x.weekday === day && x.hour === h)?.orders ?? 0; return <i key={h} role="cell" title={`${DAYS[day]} ${label(h)}: ${n}`} aria-label={`${n}`} style={{ '--share': n / most } as React.CSSProperties} />; })}</div>
        ))}
      </div>
    </div>
  );
}
