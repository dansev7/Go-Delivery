import { createContext, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { api, errorText, get, setOnExpired, token } from './api';
import { Check } from 'lucide-react';
import { ThemeChoice } from './ThemeChoice';
import { followAccount } from './themeMode';
import { Button, Field } from './ui';

export type User = { user_id: number; name: string; email: string; role: string; phone_number: string | null; address: string | null; profile_picture: string | null; metadata?: { theme?: { web?: string } } | null };

/** The websites share one remembered theme per account; the phone apps will keep their own */
const useAccountTheme = (user: User | null) => {
  const id = user?.user_id;
  const saved = user?.metadata?.theme?.web;
  // Only when somebody signs in or out: a change made here must not come back as news
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => (id ? followAccount(saved, (theme) => { api.put('/users/preferences', { client: 'web', theme }).catch(() => {}); }) : undefined), [id]);
};
type Session = { user: User; setUser: (user: User) => void; signOut: () => void };
const Context = createContext<Session | null>(null);

export const useSession = () => {
  const session = useContext(Context);
  if (!session) throw new Error('useSession needs a SessionGate');
  return session;
};

/** The half of a sign-in page that says what the website is for. On a phone only its headline shows. */
export function DoorView({ title, who, points, brand = true, children }: { title: string; who?: string; points: string[]; /** Off where the page already shows the name */ brand?: boolean; children?: ReactNode }) {
  return (
    <div className="view">
      {brand && <div className="brand">Go Delivery</div>}
      <div className="body">
        <div className="stack" style={{ gap: 10 }}><h1>{title}</h1>{who && <p className="small" style={{ fontSize: 16 }}>{who}</p>}</div>
        <div className="more">{children}<ul className="ticks">{points.map((point) => <li key={point}><Check size={20} aria-hidden />{point}</li>)}</ul></div>
      </div>
      <p className="small more">Food from restaurants in Addis Ababa, with the time it arrives.</p>
    </div>
  );
}

function SignIn({ role, title, who, points, intro, notAllowed, onDone }: { role: string; title: string; who?: string; points: string[]; intro?: ReactNode; notAllowed: string; onDone: (user: User) => void }) {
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
      <DoorView title={title} who={who} points={points}>{intro}</DoorView>
      <div>
        <form onSubmit={submit}>
          <h2 style={{ fontSize: 28, fontWeight: 800 }}>Sign in</h2>
          <Field label="Email"><input name="email" type="email" autoComplete="email" required /></Field>
          <Field label="Password"><input name="password" type="password" autoComplete="current-password" required /></Field>
          {error && <p role="alert" className="problem">{error}</p>}
          <Button big type="submit" busy={busy}>Sign in</Button>
          <div className="row" style={{ flexWrap: 'wrap', marginTop: 8 }}><span className="small">Theme</span><ThemeChoice /></div>
        </form>
      </div>
    </div>
  );
}

/** Shows the sign-in page until someone with the right role is signed in */
export function SessionGate({ role, title, who, points, intro, notAllowed, children }: { role: string; title: string; /** Who this website is for */ who?: string; /** What it does, in three lines */ points: string[]; /** Something real to look at beside the form */ intro?: ReactNode; notAllowed: string; children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(() => Boolean(token.get()));
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);
  useAccountTheme(user);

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
  return <SignIn role={role} title={title} who={who} points={points} intro={intro} notAllowed={notAllowed} onDone={setUser} />;
}

// --- Pages that visitors may see too -------------------------------------------
type Visitor = {
  /** Null for somebody without an account */ user: User | null; ready: boolean;
  signIn: (email: string, password: string) => Promise<void>; signUp: (details: { name: string; email: string; phone_number: string; password: string }) => Promise<void>; signOut: () => void;
};
const VisitorContext = createContext<Visitor | null>(null);
export const useVisitor = () => {
  const visitor = useContext(VisitorContext);
  if (!visitor) throw new Error('useVisitor needs a VisitorSession');
  return visitor;
};
/** The account has another role than this page is for */
export class WrongRole extends Error {}

export function VisitorSession({ role, children }: { role: string; children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(() => !token.get());
  useAccountTheme(user);

  useEffect(() => {
    setOnExpired(() => { token.clear(); setUser(null); });
    if (!token.get()) return;
    get<{ data: { user: User } }>('/users/profile')
      .then(({ data }) => { if (data.user.role === role) setUser(data.user); else token.clear(); })
      .catch(() => {}) // offline: the pages say so themselves
      .finally(() => setReady(true));
  }, [role]);

  const visitor = useMemo<Visitor>(() => {
    const signIn = async (email: string, password: string) => {
      const { data } = await api.post<{ token: string; user: User }>('/users/login', { email: email.trim(), password });
      if (data.user.role !== role) throw new WrongRole();
      token.set(data.token);
      setUser((await get<{ data: { user: User } }>('/users/profile')).data.user);
    };
    return {
      user, ready, signIn, signOut: () => { token.clear(); setUser(null); },
      signUp: async (details) => { await api.post('/users/register', { ...details, role }); await signIn(details.email, details.password); },
    };
  }, [user, ready, role]);
  const session = useMemo(() => user && { user, setUser, signOut: visitor.signOut }, [user, visitor]);
  return <VisitorContext.Provider value={visitor}><Context.Provider value={session}>{children}</Context.Provider></VisitorContext.Provider>;
}
