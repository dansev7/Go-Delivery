import { Children, cloneElement, createContext, Fragment, isValidElement, useCallback, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type FormEvent, type ReactElement, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Camera, CircleAlert, Search, Star, TrendingDown, TrendingUp, Utensils, X, type LucideProps } from 'lucide-react';
import { initials } from '../mobile/format';
import { imageUrl } from './api';

export type Icon = ComponentType<LucideProps>;
export type Tone = 'good' | 'soon' | 'bad' | 'info' | 'cook' | 'quiet';

export function Button({ kind = '', big, busy, icon: I, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: '' | 'soft' | 'line' | 'accent' | 'danger'; big?: boolean; busy?: boolean; icon?: Icon }) {
  return <button type="button" {...rest} disabled={busy || rest.disabled} aria-busy={busy} className={['button', kind, big && 'big'].filter(Boolean).join(' ')}>{I && <I size={19} aria-hidden />}{busy ? 'One moment' : children}</button>;
}
export const IconButton = ({ label, icon: I, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: Icon }) => (
  <button type="button" className="icon" aria-label={label} title={label} {...rest}><I size={20} aria-hidden /></button>
);
export const Tag = ({ tone = 'quiet', icon: I, children }: { tone?: Tone; icon?: Icon; children: ReactNode }) => <span className={`tag ${tone}`}>{I && <I size={14} strokeWidth={2.4} aria-hidden />}{children}</span>;

export const Card = ({ title, side, className = '', children }: { title?: string; side?: ReactNode; className?: string; children: ReactNode }) => (
  <section className={`card ${className}`}>{title && <header><h2>{title}</h2>{side}</header>}{children}</section>
);
export const Fact = ({ label, value, className = 'c3', children }: { label: string; value: string; className?: string; children?: ReactNode }) => (
  <section className={`card fact ${className}`}><p className="small" style={{ fontWeight: 600 }}>{label}</p><p className="figure">{value}</p>{children}</section>
);
/** How a number moved. `lessIsBetter` turns the colours around. */
export function Change({ now, before, lessIsBetter, unit = '%' }: { now: number; before: number; lessIsBetter?: boolean; unit?: '%' | string }) {
  if (!before) return <span className="small">Nothing to compare with yet</span>;
  const difference = unit === '%' ? Math.round((now / before - 1) * 100) : Math.round(now - before);
  if (!difference) return <Tag>Same as before</Tag>;
  const up = difference > 0;
  return <Tag tone={up === Boolean(lessIsBetter) ? 'bad' : 'good'} icon={up ? TrendingUp : TrendingDown}>{Math.abs(difference).toLocaleString('en')}{unit === '%' ? '%' : ` ${unit}`} {up ? 'more' : 'less'}</Tag>;
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
/**
 * A label with its control. What is wrong with the value is written under it and belongs to the control for screen
 * readers too: `error` from the page, or what the browser itself found (required, wrong kind of address, too short).
 */
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | null; children: ReactNode }) {
  const id = useId();
  const [found, setFound] = useState('');
  const problem = error || found;
  const tells = [hint && `${id}-hint`, problem && `${id}-problem`].filter(Boolean).join(' ') || undefined;
  // The first control gets the words; a button next to it does not
  const parts = Children.toArray(children);
  const first = parts.findIndex((part) => isValidElement(part));
  const controls = parts.map((part, i) => (i === first ? cloneElement(part as ReactElement<Record<string, unknown>>, { 'aria-describedby': tells, 'aria-invalid': problem ? true : undefined }) : part));
  return (
    <div className="field" onInvalidCapture={(e: FormEvent) => setFound((e.target as Control).validationMessage || 'Please check this field')} onInputCapture={(e: FormEvent) => { if (found && (e.target as Control).validity.valid) setFound(''); }}>
      {/* Hint and problem stand beside the label, not in it: the name of a field is its label alone */}
      <label><span>{label}</span>{controls}</label>
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      {problem && <small className="problem" id={`${id}-problem`}><CircleAlert size={16} aria-hidden />{problem}</small>}
    </div>
  );
}
export const SearchBox = ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => (
  <label className="search"><Search size={19} aria-hidden /><span className="hidden">{label}</span><input type="search" placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} /></label>
);
export const Choice = <V extends string | number>({ label, value, options, onChange }: { label: string; value: V; options: [V, string][]; onChange: (value: V) => void }) => (
  <div className="choice" role="group" aria-label={label}>{options.map(([v, title]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{title}</button>)}</div>
);
export const Switch = ({ label, on, words, onChange, disabled }: { label: string; on: boolean; words: [string, string]; onChange: (on: boolean) => void; disabled?: boolean }) => (
  <button type="button" role="switch" className="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}><i />{on ? words[0] : words[1]}</button>
);

export function Photo({ image, alt = '', width, height, style, icon: I = Utensils }: { image?: string | null; alt?: string; width: number | string; height: number; style?: CSSProperties; icon?: Icon }) {
  const [broken, setBroken] = useState<string>();
  const src = imageUrl(image);
  if (!src || broken === src) return <span className="photo blank" style={{ width, height, ...style }} aria-hidden><I size={Math.min(34, height / 2.4)} /></span>;
  return <img className="photo" src={src} alt={alt} loading="lazy" style={{ width, height, ...style }} onError={() => setBroken(src)} />;
}
export const Avatar = ({ name, image, size = 40 }: { name: string; image?: string | null; size?: number }) => {
  const src = imageUrl(image);
  return src ? <img className="avatar" src={src} alt="" width={size} height={size} /> : <span className="avatar" aria-hidden style={{ width: size, height: size, fontSize: Math.max(14, size * 0.36) }}>{initials(name)}</span>;
};
export const Stars = ({ rating, size = 18 }: { rating: number; size?: number }) => (
  <span role="img" aria-label={`${rating} out of 5 stars`} style={{ display: 'inline-flex', gap: 2 }}>
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} aria-hidden fill={n <= Math.round(rating) ? 'var(--accent)' : 'none'} color={n <= Math.round(rating) ? 'var(--warning)' : 'var(--border-strong)'} strokeWidth={1.8} />)}
  </span>
);
export const TimePlate = ({ size, time, label }: { size: number; time: string; label?: string }) => (
  <div className="time-plate" style={{ width: size, height: size, borderRadius: size < 100 ? 12 : 16 }}><b className="figure" style={{ fontSize: size * 0.3 }}>{time}</b>{label && <span style={{ fontSize: Math.max(13, size * 0.09), fontWeight: 600 }}>{label}</span>}</div>
);

/** Photos from a phone are huge: make them at most 1600 pixels wide before sending */
const shrink = async (file: File) => {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.86);
};
export function PhotoButton({ label, onPick }: { label: string; onPick: (image: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  return (
    <>
      <Button kind="line" icon={Camera} onClick={() => input.current?.click()}>{label}</Button>
      <input ref={input} type="file" accept="image/*" hidden aria-label={label} onChange={async ({ target }) => {
        const [file] = target.files ?? [];
        target.value = '';
        if (file) await shrink(file).then(onPick, () => toast('This file could not be read as a picture', true));
      }} />
    </>
  );
}

/** A window on top of the page. Mount it to open it. */
export function Dialog({ title, onClose, stay = false, children }: { title: string; onClose: () => void; /** Only its own button closes it: what it shows cannot be seen again */ stay?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close(); }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); if (!stay) onClose(); }} onClick={(e) => { if (e.target === ref.current && !stay) onClose(); }}>
      <div className="sheet"><header><h2>{title}</h2>{!stay && <IconButton label="Close" icon={X} onClick={onClose} />}</header>{children}</div>
    </dialog>
  );
}
export function Confirm({ title, text, action, onYes, onClose }: { title: string; text: string; action: string; onYes: () => Promise<unknown>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{text}</p>
      <div className="actions"><Button kind="danger" busy={busy} onClick={async () => { setBusy(true); await onYes(); setBusy(false); }}>{action}</Button><Button kind="line" onClick={onClose}>Go back</Button></div>
    </Dialog>
  );
}

const ToastContext = createContext<(text: string, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastContext);
export function Toasts({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ text: string; bad: boolean }>();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((text: string, bad = false) => {
    clearTimeout(timer.current);
    setMessage({ text, bad });
    timer.current = setTimeout(() => setMessage(undefined), bad ? 7000 : 3500);
  }, []);
  return <ToastContext.Provider value={show}>{children}<div role="status" className={`toast ${message?.bad ? 'bad' : ''}`}>{message?.text}</div></ToastContext.Provider>;
}

/** `group` starts a new part of the menu */
export type NavItem = { to: string; title: string; icon: Icon; count?: number; group?: string };
export const Shell = ({ brand, items, name, detail, picture }: { brand: string; items: NavItem[]; name: string; detail: string; picture?: string | null }) => (
  <div className="shell">
    <nav className="side" aria-label="Main">
      <div className="brand">{brand}</div>
      {items.map(({ to, title, icon: I, count, group }) => <Fragment key={to}>{group && <span className="group">{group}</span>}<NavLink to={to}><I size={21} aria-hidden />{title}{count ? <span className="count">{count}</span> : null}</NavLink></Fragment>)}
      <div className="who"><Avatar name={name} image={picture} /><span><b>{name}</b><small>{detail}</small></span></div>
    </nav>
    <main><Outlet /></main>
  </div>
);
export function Head({ title, text, children }: { title: string; text?: ReactNode; children?: ReactNode }) {
  useEffect(() => {
    document.title = `${title}, Go Delivery`;
    // On a phone the menu scrolls sideways: keep the current page in view
    document.querySelector('nav [aria-current=page]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [title]);
  return <div className="head"><div><h1>{title}</h1>{text && <p>{text}</p>}</div>{children && <div className="actions">{children}</div>}</div>;
}
export const Empty = ({ title, text, children }: { title: string; text?: string; children?: ReactNode }) => <div className="empty"><h2>{title}</h2>{text && <p>{text}</p>}{children}</div>;
/** Grey shapes where the page will be, so nothing jumps when it arrives */
export const Bones = ({ rows = 3 }: { rows?: number }) => (
  <div role="status" aria-label="Loading" className="stack">
    <div className="grid">{[1, 2, 3, 4].map((n) => <span key={n} className="bone c3" style={{ height: 104 }} />)}</div>
    <Card><div className="stack" style={{ gap: 14 }}>{Array.from({ length: rows }, (_, i) => <span key={i} className="bone" style={{ height: 44, width: `${100 - i * 9}%` }} />)}</div></Card>
  </div>
);
export const Waiting = ({ error, retry }: { error?: string; retry: () => void }) => (error ? <Card><Empty title="Could not load this page" text={error}><Button onClick={retry}>Try again</Button></Empty></Card> : <Bones />);

/** One bar a day. Hover or tab to a bar for its numbers; the last one is today. */
export function DayBars({ label, days }: { label: string; days: { key: string; name: string; value: number; tip: string }[] }) {
  const most = Math.max(1, ...days.map((d) => d.value));
  const marks = days.length <= 7 ? days : [0, 0.25, 0.5, 0.75, 1].map((p) => days[Math.round(p * (days.length - 1))]!);
  return (
    <>
      <div className="bars" role="group" aria-label={label}>
        {days.map((d, i) => (
          <button key={d.key} type="button" className={i === days.length - 1 ? 'now' : ''} aria-label={`${d.name}, ${d.tip}`}>
            <i style={{ height: d.value ? `${(d.value / most) * 100}%` : 2 }} /><span className="tip"><b>{d.name}</b><br />{d.tip}</span>
          </button>
        ))}
      </div>
      <div className="axis" aria-hidden style={days.length <= 7 ? { justifyContent: 'space-around' } : undefined}>{marks.map((d) => <span key={d.key}>{d.name}</span>)}</div>
      {/* The same figures for who cannot point at a narrow bar, or does not see the chart */}
      <details className="as-table"><summary>Show as a table</summary>
        <div className="scroll" tabIndex={0} role="region" aria-label={`${label}, as a table`}><table><thead><tr><th scope="col">Day</th><th scope="col">Figures</th></tr></thead><tbody>{days.map((d) => <tr key={d.key}><th scope="row" style={{ paddingTop: 10, color: 'inherit', fontSize: 'inherit' }}>{d.name}</th><td>{d.tip}</td></tr>)}</tbody></table></div>
      </details>
    </>
  );
}
