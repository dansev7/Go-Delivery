import { Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { Button, IconButton } from '@shared/ui';
import type { OptionGroup } from '../lib/data';

const CHOICE = { name: '', price: 0, available: true };
/** Sizes, extras and other choices. Prices are added to the price of the dish. */
export function OptionsEditor({ options, onChange }: { options: OptionGroup[]; onChange: (options: OptionGroup[]) => void }) {
  const setGroup = (at: number, change: Partial<OptionGroup>) => onChange(options.map((g, i) => (i === at ? { ...g, ...change } : g)));
  const setChoices = (at: number, choices: OptionGroup['choices']) => setGroup(at, { choices, max: Math.min(options[at]!.max, Math.max(1, choices.length)) });
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div><b>Options</b><br /><small>Sizes, extras or a choice of side. Leave it out if there is nothing to choose.</small></div>
      {options.map((group, g) => (
        <div key={g} className="group" role="group" aria-label={group.name || `Group ${g + 1}`}>
          <div className="group-head"><input required maxLength={60} aria-label="What is chosen" placeholder="Size" value={group.name} onChange={(e) => setGroup(g, { name: e.target.value })} /><IconButton label={`Delete ${group.name || 'this group'}`} icon={Trash2} onClick={() => onChange(options.filter((_, i) => i !== g))} /></div>
          {group.choices.map((choice, c) => {
            const set = (change: Partial<typeof choice>) => setChoices(g, group.choices.map((x, i) => (i === c ? { ...x, ...change } : x)));
            return (
              <div key={c} className={`choice-row ${choice.available ? '' : 'off'}`}>
                <input required maxLength={60} aria-label="Choice" placeholder="Large" value={choice.name} onChange={(e) => set({ name: e.target.value })} />
                <input type="number" inputMode="decimal" min={0} max={100000} step="0.01" aria-label={`Price added for ${choice.name || 'this choice'}, in birr`} value={choice.price || ''} placeholder="+0 Br" onChange={(e) => set({ price: Number(e.target.value) })} />
                <IconButton label={choice.available ? `Mark ${choice.name || 'this choice'} as sold out` : `Offer ${choice.name || 'this choice'} again`} icon={choice.available ? Eye : EyeOff} onClick={() => set({ available: !choice.available })} />
                <IconButton label={`Delete ${choice.name || 'this choice'}`} icon={Trash2} disabled={group.choices.length === 1} onClick={() => setChoices(g, group.choices.filter((_, i) => i !== c))} />
              </div>
            );
          })}
          <div className="actions" style={{ justifyContent: 'space-between' }}>
            <Button kind="soft" icon={Plus} style={{ minHeight: 40 }} disabled={group.choices.length >= 30} onClick={() => setChoices(g, [...group.choices, CHOICE])}>Add a choice</Button>
            <label className="check"><input type="checkbox" checked={group.required} onChange={(e) => setGroup(g, { required: e.target.checked })} />Must choose</label>
            <label className="check">At most <select value={group.max} onChange={(e) => setGroup(g, { max: Number(e.target.value) })} style={{ minHeight: 40, borderRadius: 10, border: '1px solid var(--border-strong)', background: 'var(--surface)', padding: '0 8px' }}>{group.choices.map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
          </div>
        </div>
      ))}
      <div><Button kind="line" icon={Plus} disabled={options.length >= 10} onClick={() => onChange([...options, { name: '', required: false, max: 1, choices: [CHOICE] }])}>Add options</Button></div>
    </div>
  );
}
