import { useState } from 'react';
import { MessageCircleQuestion, TrendingDown, TrendingUp } from 'lucide-react';
import { Assistant } from '@shared/Assistant';
import { ForecastChart, HeatMap, Points, SourceTag } from '@shared/insights';
import { Button, Card, Change, Choice, Dialog, Empty, Fact, Head, Photo, Tag, Waiting } from '@shared/ui';
import { useLoad } from '@shared/useLoad';
import { birr, plural } from '../../../../packages/mobile/format';
import { clockText, partOfDay } from '../../../../packages/mobile/time';
import { getInsights, getSummary, type DishFacts } from '../lib/data';

const ORDER = { rising: 0, falling: 1, unsold: 2, steady: 3 };
const Trend = ({ dish }: { dish: DishFacts }) => ({
  rising: <Tag tone="good" icon={TrendingUp}>Rising</Tag>, falling: <Tag tone="bad" icon={TrendingDown}>Falling</Tag>, unsold: <Tag tone="soon">Not sold</Tag>, steady: <Tag>Steady</Tag>,
}[dish.trend]);

export default function InsightsPage() {
  const [days, setDays] = useState(30);
  const [asking, setAsking] = useState(false);
  const { data, error, reload } = useLoad(() => getInsights(days), days);
  // Written after the figures are there, because it may take some seconds
  const { data: summary, error: summaryError } = useLoad(() => getSummary(days), days);
  const dishes = data && [...data.dishes].sort((a, b) => ORDER[a.trend] - ORDER[b.trend] || Number(b.revenue) - Number(a.revenue)).slice(0, 12);
  return (
    <>
      <Head title="Insights" text="What sells, when, and what to expect">
        <Choice label="Period" value={days} onChange={setDays} options={[[7, '7 days'], [30, '30 days'], [90, '90 days']]} />
        <Button kind="accent" icon={MessageCircleQuestion} onClick={() => setAsking(true)}>Ask about your restaurant</Button>
      </Head>
      {!data ? <Waiting error={error} retry={reload} /> : (
        <div className="grid">
          <Card title="In short" className="c7" side={summary && <SourceTag source={summary.source} />}>
            {summary ? <Points points={summary.points} /> : summaryError ? <p role="alert" className="problem">{summaryError}</p> : <div className="stack" role="status" aria-label="Loading" style={{ gap: 12 }}>{[96, 88, 92].map((w) => <span key={w} className="bone" style={{ height: 34, width: `${w}%` }} />)}</div>}
          </Card>
          <Card title="The next 7 days" className="c5">
            {data.forecast ? (
              <>
                <ForecastChart days={data.forecast.days} />
                <p className="small" style={{ marginTop: 14 }}>{`From the last ${data.forecast.weeks} weeks, recent ones more. The line shows how much it may vary.${data.forecast.off_by_percent === null ? '' : ` Last week this would have been ${data.forecast.off_by_percent}% off.`}`}</p>
              </>
            ) : <Empty title="Not enough orders yet" text="A forecast needs two weeks with orders. Before that it would only be a guess." />}
          </Card>
          <Fact label="Sales" value={birr(Math.round(Number(data.totals.revenue)))}><Change now={Number(data.totals.revenue)} before={Number(data.totals.revenue_before)} /></Fact>
          <Fact label="Orders" value={String(data.totals.orders)}><Change now={data.totals.orders} before={data.totals.orders_before} /></Fact>
          <Fact label="Guests who came back" value={data.totals.customers ? `${Math.round((data.totals.returning / data.totals.customers) * 100)}%` : '0%'}><p className="small">{data.totals.returning} of {data.totals.customers} ordered more than once</p></Fact>
          <Fact label="You accept within" value={data.totals.accept_minutes === null ? 'No data' : `${data.totals.accept_minutes} min`}><p className="small">{data.totals.cook_minutes === null ? 'Press Ready to see your cooking time' : `and cook in ${data.totals.cook_minutes} min`}</p></Fact>
          <Card title="Dishes" className="c7">
            {dishes!.length === 0 ? <Empty title="Your menu is empty" /> : (
              <div className="scroll" tabIndex={0} role="region" aria-label="Table, scrolls sideways"><table style={{ minWidth: 500 }}>
                <thead><tr><th>Dish</th><th className="num">Portions</th><th className="num">Before</th><th className="num">Sales</th><th>Trend</th></tr></thead>
                <tbody>{dishes!.map((d) => <tr key={d.menu_item_id}><td><div className="row"><Photo image={d.image} width={44} height={44} /><b>{d.name}</b></div></td><td className="num">{d.sold}</td><td className="num">{d.sold_before}</td><td className="num">{birr(Math.round(Number(d.revenue)))}</td><td><Trend dish={d} /></td></tr>)}</tbody>
              </table></div>
            )}
            <p className="small" style={{ marginTop: 12 }}>A change counts as a trend only when it is too big for chance.</p>
          </Card>
          <Card title="What guests write about" className="c5" side={data.feedback.average !== null && <span className="small">{data.feedback.average} stars, {plural(data.feedback.reviews, 'review')}</span>}>
            {data.feedback.themes.length === 0 ? <Empty title="Nothing written yet" text="Themes appear when guests write a review." /> : (
              <ul className="list">{data.feedback.themes.slice(0, 5).map((t) => (
                <li key={t.theme}><div className="row"><b className="grow">{t.theme}</b>{t.good > 0 && <Tag tone="good">{t.good} happy</Tag>}{t.bad > 0 && <Tag tone="bad">{t.bad} unhappy</Tag>}</div>{(t.bad_quote ?? t.good_quote) && <small>“{t.bad_quote ?? t.good_quote}”</small>}</li>
              ))}</ul>
            )}
          </Card>
          <Card title="When orders come" side={data.busy.busiest_hour !== null && <span className="small">Busiest: {data.busy.busiest_day}, around {clockText(data.busy.busiest_hour * 60)} {partOfDay(data.busy.busiest_hour * 60)}</span>}>
            {data.busy.hours.length ? <HeatMap hours={data.busy.hours} /> : <Empty title="No orders in this period" />}
          </Card>
        </div>
      )}
      {asking && (
        <Dialog title="Ask about your restaurant" onClose={() => setAsking(false)}>
          <Assistant url="/assistant/restaurant" hello="I can look at your sales, dishes, busy times, reviews and the forecast. Only yours." starters={['Which dishes made the most money?', 'What are guests complaining about?', 'When are we busiest?']} placeholder="How many orders did we get this week?" />
        </Dialog>
      )}
    </>
  );
}
