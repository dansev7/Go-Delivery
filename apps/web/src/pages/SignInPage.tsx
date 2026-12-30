import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { errorText } from '@shared/api';
import { useVisitor, WrongRole } from '@shared/session';
import { Button, Field } from '@shared/ui';
import { City } from '../parts/City';
import { useTitle } from '../parts/Layout';

/** Only pages of this website: a link must not send people somewhere else after signing in */
const safe = (to: string | null) => (to && /^\/(?!\/)[\w/?=&-]*$/.test(to) ? to : '/food');

export default function SignInPage() {
  const { user, signIn, signUp } = useVisitor();
  const [params] = useSearchParams();
  const isNew = useLocation().pathname === '/sign-up';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useTitle(isNew ? 'New account' : 'Sign in');
  const back = safe(params.get('to'));
  if (user) return <Navigate to={back} replace />;
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const f = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError('');
    try {
      await (isNew ? signUp({ name: f.name!.trim(), email: f.email!.trim(), phone_number: f.phone_number!.trim(), password: f.password! }) : signIn(f.email!, f.password!));
    } catch (e) {
      setError(e instanceof WrongRole ? 'This website is for customers. Restaurants, riders and the office have their own.' : errorText(e));
      setBusy(false);
    }
  };
  const query = params.get('to') ? `?to=${encodeURIComponent(back)}` : '';
  return (
    <div className="door" style={{ minHeight: 'calc(100dvh - 68px)' }}>
      <div className="view"><span className="disc" /><City /><h1>{isNew ? 'Good to have you here.' : 'Hungry again?'}</h1></div>
      <div>
        <form onSubmit={submit}>
          <h2 style={{ fontSize: 28, fontWeight: 800 }}>{isNew ? 'New account' : 'Sign in'}</h2>
          {isNew && <Field label="Name"><input name="name" autoComplete="name" required minLength={2} maxLength={100} /></Field>}
          <Field label="Email"><input name="email" type="email" autoComplete="email" required /></Field>
          {isNew && <Field label="Phone" hint="The rider calls you when they cannot find you"><input name="phone_number" type="tel" autoComplete="tel" required minLength={9} /></Field>}
          <Field label="Password" hint={isNew ? 'At least 8 characters, with a small letter, a capital letter and a number' : undefined}><input name="password" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} required minLength={isNew ? 8 : undefined} /></Field>
          {error && <p role="alert" className="problem">{error}</p>}
          <Button big type="submit" busy={busy}>{isNew ? 'Make my account' : 'Sign in'}</Button>
          <p>{isNew ? <>You have one? <Link to={`/sign-in${query}`}>Sign in</Link></> : <>New here? <Link to={`/sign-up${query}`}>Make an account</Link></>}</p>
        </form>
      </div>
    </div>
  );
}
