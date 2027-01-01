// Parts that every page uses: what they tell people who do not see colours, or do not see at all.
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { api } from '@shared/api';
import { ThemeChoice } from '@shared/ThemeChoice';
import { Button, Choice, DayBars, Field } from '@shared/ui';
import App from '../src/App';

const said = (input: HTMLElement) => (input.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean).map((id) => document.getElementById(id)?.textContent);

describe('a field', () => {
  it('belongs to its label and its hint', () => {
    render(<Field label="Phone" hint="We call you at the door"><input /></Field>);
    const input = screen.getByLabelText('Phone');
    expect(said(input)).toEqual(['We call you at the door']);
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });
  it('says what is wrong, in words that belong to the control', () => {
    const { rerender } = render(<Field label="Phone" hint="We call you" error="This number is too short"><input /></Field>);
    const input = screen.getByLabelText('Phone');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(said(input)).toEqual(['We call you', 'This number is too short']);
    rerender(<Field label="Phone" hint="We call you"><input /></Field>);
    expect(screen.getByLabelText('Phone').getAttribute('aria-invalid')).toBeNull();
  });
  it('shows what the browser found until it is put right', async () => {
    render(<form><Field label="Email"><input type="email" required /></Field><button>Send</button></form>);
    const input = screen.getByLabelText('Email') as HTMLInputElement;
    fireEvent.invalid(input); // what a browser does when a form is sent with this field empty
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(said(input)).toHaveLength(1);
    await userEvent.type(input, 'hanna@example.com');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(said(input)).toEqual([]);
  });
  it('marks only the control, not a button beside it', () => {
    render(<Field label="Spot" error="Not a place"><input /><button type="button">Here</button></Field>);
    expect(screen.getByRole('button', { name: 'Here' }).getAttribute('aria-invalid')).toBeNull();
  });
});

describe('choices and buttons', () => {
  it('a segmented choice tells which one is chosen', async () => {
    const change = vi.fn();
    render(<Choice label="Period" value={7} onChange={change} options={[[7, '7 days'], [30, '30 days']]} />);
    const group = screen.getByRole('group', { name: 'Period' });
    expect(within(group).getByRole('button', { pressed: true }).textContent).toBe('7 days');
    await userEvent.click(within(group).getByRole('button', { name: '30 days' }));
    expect(change).toHaveBeenCalledWith(30);
  });
  it('a busy button cannot be pressed twice and says so', () => {
    render(<Button busy>Save</Button>);
    const button = screen.getByRole('button') as HTMLButtonElement;
    expect([button.disabled, button.getAttribute('aria-busy'), button.textContent]).toEqual([true, 'true', 'One moment']);
  });
  it('a chart comes with its figures as a table', () => {
    render(<DayBars label="Orders each day" days={[{ key: 'a', name: 'Monday', value: 3, tip: '3 orders' }, { key: 'b', name: 'Today', value: 5, tip: '5 orders' }]} />);
    expect(screen.getByRole('button', { name: 'Today, 5 orders' }).className).toBe('now');
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(within(table).getByRole('rowheader', { name: 'Today' })).toBeTruthy();
  });
});

describe('the theme', () => {
  it('offers System, Light and Dark, and remembers the press', async () => {
    localStorage.clear();
    render(<ThemeChoice />);
    const group = screen.getByRole('group', { name: 'Theme' });
    expect(within(group).getAllByRole('button').map((b) => b.textContent)).toEqual(['System', 'Light', 'Dark']);
    expect(within(group).getByRole('button', { pressed: true }).textContent).toBe('System');
    await userEvent.click(within(group).getByRole('button', { name: 'Dark' }));
    expect([document.documentElement.dataset.theme, localStorage.getItem('theme')]).toEqual(['dark', 'dark']);
    expect(within(group).getByRole('button', { pressed: true }).textContent).toBe('Dark');
    await userEvent.click(within(group).getByRole('button', { name: 'System' }));
  });
  it('can be chosen by a visitor who is not signed in', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as never);
    window.history.pushState({}, '', '/sign-in');
    render(<App />);
    expect(await screen.findByRole('group', { name: 'Theme' })).toBeTruthy();
    expect(screen.getByLabelText('Email')).toBeTruthy();
  });
});
