import { useState } from 'react';
import { REASONS } from './orders';
import { Button, Dialog, Field } from './ui';

/** Asks why, because the customer reads it. The reason may be left out. */
export function CancelOrder({ title, text, onYes, onClose }: { title: string; text: string; onYes: (reason: string) => Promise<unknown>; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Dialog title={title} onClose={onClose}>
      <p>{text}</p>
      <div className="actions">{REASONS.map((r) => <button key={r} type="button" className={`button ${reason === r ? '' : 'soft'}`} aria-pressed={reason === r} style={{ minHeight: 40, padding: '0 14px' }} onClick={() => setReason(reason === r ? '' : r)}>{r}</button>)}</div>
      <Field label="Reason, for the customer to read"><input maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
      <div className="actions"><Button kind="danger" busy={busy} onClick={async () => { setBusy(true); await onYes(reason.trim()); setBusy(false); }}>Cancel order</Button><Button kind="line" onClick={onClose}>Go back</Button></div>
    </Dialog>
  );
}
