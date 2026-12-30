import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { api } from '@shared/api';
import { Assistant } from '@shared/Assistant';

const show = () => render(<Assistant url="/assistant/food" hello="Hello" starters={['Something spicy']} placeholder="Your wish" extra={() => <p>cards</p>} />);
const answer = (data: object) => ({ data: { source: 'ai', reply: 'Try the tibs.', next: ['Cheaper'], ...data } });

describe('the assistant panel', () => {
  it('sends the conversation, shows the answer and says that AI wrote it', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValueOnce(answer({})).mockResolvedValueOnce(answer({ source: 'built-in', reply: 'One dish fits.', looked_at: ['Dishes'] }));
    show();
    await userEvent.click(screen.getByRole('button', { name: 'Something spicy' }));
    expect(await screen.findByText('Try the tibs.')).toBeTruthy();
    expect(screen.getByText('AI answer. It can be wrong.')).toBeTruthy();
    expect(screen.getByText('cards')).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Your wish'), 'Cheaper{Enter}');
    expect(await screen.findByText(/fixed rules, without AI. Looked at: Dishes/)).toBeTruthy();
    expect((post.mock.calls[1]![1] as { messages: object[] }).messages).toEqual([{ role: 'user', text: 'Something spicy' }, { role: 'assistant', text: 'Try the tibs.' }, { role: 'user', text: 'Cheaper' }]);
  });
  it('shows markup from an answer as plain text', async () => {
    vi.spyOn(api, 'post').mockResolvedValue(answer({ reply: '<img src=x onerror=alert(1)>' }));
    const { container } = show();
    await userEvent.click(screen.getByRole('button', { name: 'Something spicy' }));
    expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
  });
  it('survives a failure and leaves it out of the next question', async () => {
    const post = vi.spyOn(api, 'post').mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(answer({}));
    show();
    await userEvent.type(screen.getByLabelText('Your wish'), 'One{Enter}');
    expect(await screen.findByText(/could not answer/)).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Your wish'), 'Two{Enter}');
    await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    expect(JSON.stringify(post.mock.calls[1]![1])).not.toContain('could not answer');
  });
});
