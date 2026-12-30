import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { errorText } from '@shared/api';
import { Button, Card, Choice, Field } from '@shared/ui';
import { apply, type Application } from '../lib/data';
import { useTitle } from '../parts/Layout';

const NEXT = { restaurant: ['We call you within a few days', 'You show us your business licence', 'You get your account and put your menu online'], rider: ['We call you within a few days', 'You show us your ID and driving licence', 'You get your account and start when you like'] };

export default function JoinPage() {
  useTitle('Work with us');
  const [params, setParams] = useSearchParams();
  const kind = params.get('as') === 'rider' ? 'rider' : 'restaurant';
  const [state, setState] = useState<{ busy?: boolean; error?: string; done?: boolean }>({});
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget)) as unknown as Application;
    setState({ busy: true });
    try { await apply({ ...form, kind }); setState({ done: true }); } catch (e) { setState({ error: errorText(e) }); }
  };
  return (
    <div className="wide page">
      <div className="pair" style={{ alignItems: 'start' }}>
        <div className="say"><h1 style={{ fontSize: 'clamp(32px, 4.6vw, 56px)' }}>{kind === 'rider' ? 'Ride when it suits you' : 'Your kitchen, all over the city'}</h1>
          <ol className="stack" style={{ gap: 16 }}>{NEXT[kind].map((t, i) => <li key={t} className="row"><b style={{ fontSize: 26, color: 'var(--plum)', width: 24 }}>{i + 1}</b><span>{t}</span></li>)}</ol></div>
        <Card>
          {state.done ? <div className="empty" role="status"><h2>Thank you</h2><p>We have your application and will call you.</p></div> : (
            <form className="stack" style={{ gap: 16 }} onSubmit={submit}>
              <div><Choice label="I am" value={kind} onChange={(as) => { setParams({ as }, { replace: true }); setState({}); }} options={[['restaurant', 'A restaurant'], ['rider', 'A rider']]} /></div>
              {kind === 'restaurant' && <Field label="Name of the restaurant"><input name="business" required maxLength={100} /></Field>}
              <div className="fields"><Field label="Your name"><input name="name" autoComplete="name" required minLength={2} maxLength={100} /></Field><Field label="Phone"><input name="phone_number" type="tel" autoComplete="tel" required minLength={9} maxLength={20} /></Field></div>
              <Field label="Email"><input name="email" type="email" autoComplete="email" required /></Field>
              <div className="fields"><Field label={kind === 'rider' ? 'Where do you want to ride?' : 'Where is it?'}><input name="location" required={kind === 'restaurant'} maxLength={200} placeholder="Bole, near…" /></Field>{kind === 'rider' && <Field label="You ride a"><select name="vehicle" defaultValue="motorcycle"><option value="motorcycle">Motorcycle</option><option value="bicycle">Bicycle</option><option value="scooter">Scooter</option><option value="car">Car</option></select></Field>}</div>
              <Field label="Anything we should know?"><textarea name="message" rows={3} maxLength={1000} /></Field>
              {state.error && <p role="alert" className="problem">{state.error}</p>}
              <div><Button type="submit" big busy={state.busy}>Send application</Button></div>
              <small>We use these details only to talk to you about working together.</small>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
