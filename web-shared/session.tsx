import { createContext, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { api, errorText, get, setOnExpired, token } from './api';
import { Button, Field } from './ui';

export type User = { user_id: number; name: string; email: string; role: string; phone_number: string | null; address: string | null; profile_picture: string | null };
type Session = { user: User; setUser: (user: User) => void; signOut: () => void };
const Context = createContext<Session | null>(null);

export const useSession = () => {
  const session = useContext(Context);
  if (!session) throw new Error('useSession needs a SessionGate');
  return session;
};

const City = () => (
  <svg className="city" viewBox="0 0 800 150" preserveAspectRatio="none" aria-hidden="true">
    <path fill="#32102a" d="M0 150V92h52V60h58v44h34V34h46v58h40V70h62v34h38V20h20V6h16v14h20v78h44V56h56v46h36a44 44 0 0 1 88 0h30V44h48v52h42V68h80v82z" />
  </svg>
);

function SignIn({ role, title, notAllowed, onDone }: { role: string; title: string; notAllowed: string; onDone: (user: User) => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post<{ token: string; user: User }>('/users/login', { email: String(form.get('email')).trim(), password: form.get('password') });
      if (data.user.role !== role) return setError(notAllowed);
      token.set(data.token);
      onDone((await get<{ data: { user: User } }>('/users/profile')).data.user);
    } catch (e) {
      setError(errorText(e, 'Could not sign you in. Please try again.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="door">
      <div className="view"><span className="disc" /><City /><h1>{title}</h1></div>
      <div>
        <form onSubmit={submit}>
          <h2 style={{ fontSize: 28, fontWeight: 800 }}>Sign in</h2>
          <Field label="Email"><input name="email" type="email" autoComplete="email" required /></Field>
          <Field label="Password"><input name="password" type="password" autoComplete="current-password" required /></Field>
          {error && <p role="alert" className="problem">{error}</p>}
          <Button big type="submit" busy={busy}>Sign in</Button>
        </form>
      </div>
    </div>
  );
}

/** Shows the sign-in page until someone with the right role is signed in */
export function SessionGate({ role, title, notAllowed, children }: { role: string; title: string; notAllowed: string; children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(() => Boolean(token.get()));
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setOnExpired(() => { token.clear(); setUser(null); });
    if (!token.get()) return;
    get<{ data: { user: User } }>('/users/profile')
      .then(({ data }) => { if (data.user.role === role) setUser(data.user); else token.clear(); })
      .catch((e) => { if (token.get()) setProblem(errorText(e)); })
      .finally(() => setChecking(false));
  }, [role, attempt]);

  const session = useMemo(() => user && { user, setUser, signOut: () => { token.clear(); setUser(null); } }, [user]);
  if (checking) return null;
  if (session) return <Context.Provider value={session}>{children}</Context.Provider>;
  if (problem) {
    return <div className="empty" style={{ paddingTop: 120 }}><h2>Could not open the dashboard</h2><p>{problem}</p><Button onClick={() => { setProblem(''); setChecking(true); setAttempt(attempt + 1); }}>Try again</Button></div>;
  }
  return <SignIn role={role} title={title} notAllowed={notAllowed} onDone={setUser} />;
}
