// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGame, reduce } from '@lagos/engine';
import type { Session } from '@/lib/session';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import Game from '@/components/Game';
import Setup from '@/app/setup/page';

const KEY = 'lagos-tycoon:session:v1';
const read = (): Session => JSON.parse(window.localStorage.getItem(KEY)!);

beforeEach(() => { window.localStorage.clear(); push.mockClear(); vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('pass and play flow', () => {
  it('Setup saves a 4-player game and goes to /play', () => {
    render(<Setup />);
    fireEvent.click(screen.getByText('Start game'));
    const s = read();
    expect(s.seats.map((x) => x.name)).toEqual(['Tunde', 'Amaka', 'Chidi', 'Bisi']);
    expect(s.seats.map((x) => x.bot)).toEqual([null, null, 'cautious', 'balanced']);
    expect(s.state.players[0]!.cash).toBe(1500);
    expect(push).toHaveBeenCalledWith('/play');
  });

  it('hands the phone between two humans before each turn', () => {
    window.localStorage.setItem(KEY, JSON.stringify({ seats: [{ name: 'Tunde', color: '#0B6B3A', bot: null }, { name: 'Amaka', color: '#D4468B', bot: null }], state: createGame(['Tunde', 'Amaka'], 4) }));
    render(<Game />);
    expect(screen.getByText('Pass the phone to Tunde')).toBeTruthy();
    fireEvent.click(screen.getByText('I’m Tunde'));
    fireEvent.click(screen.getByText('Roll dice'));
    expect(screen.getAllByText(/Tunde rolled/).length).toBeGreaterThan(0);
  });

  it('plays several rounds with a human and a bot, with no errors', () => {
    window.localStorage.setItem(KEY, JSON.stringify({ seats: [{ name: 'Tunde', color: '#0B6B3A', bot: null }, { name: 'Bisi', color: '#D4468B', bot: 'balanced' }], state: createGame(['Tunde', 'Bisi'], 11) }));
    render(<Game />);
    const click = (re: RegExp): boolean => {
      const b = screen.queryAllByRole('button').find((x) => re.test(x.textContent ?? '') && !(x as HTMLButtonElement).disabled);
      if (b) { fireEvent.click(b); return true; }
      return false;
    };
    for (let n = 0; n < 400 && read().state.round < 4 && read().state.phase !== 'over'; n++) {
      const acted = click(/^(Okay|Continue|Collect)$/) || click(/^Roll/) || click(/^Buy/) || click(/^End turn/) || click(/^Pass$/) || click(/^Pay ₦/) || click(/^Reject/) || click(/^Declare/);
      if (!acted) act(() => { vi.advanceTimersByTime(900); });
      expect(screen.queryByRole('alert')).toBeNull();
    }
    const s = read().state;
    expect(s.round >= 4 || s.phase === 'over').toBe(true);
    expect(s.log.some((l) => l.startsWith('Bisi'))).toBe(true); // the bot really played
  });

  const tradeSession = () => {
    const state = createGame(['Tunde', 'Bisi'], 21);
    state.holdings[1] = { owner: 0, houses: 0, mortgaged: false };
    window.localStorage.setItem(KEY, JSON.stringify({ seats: [{ name: 'Tunde', color: '#0B6B3A', bot: null }, { name: 'Bisi', color: '#D4468B', bot: 'balanced' }], state }));
  };
  const offer = () => {
    render(<Game />);
    fireEvent.click(screen.getByText('Propose trade'));
    fireEvent.click(screen.getByLabelText('You give: Mushin'));
    fireEvent.change(screen.getByLabelText('You get: cash from Bisi'), { target: { value: '300' } });
    fireEvent.click(screen.getByText('Send offer'));
  };

  it('a human can offer a trade to a bot and the bot answers it', () => {
    tradeSession(); offer();
    expect(read().state.phase).toBe('trade');
    expect(screen.getByText('Offer sent to Bisi')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(900); });
    const s = read().state;
    expect(s.phase).toBe('roll');
    expect(s.log.some((l) => /accepted the trade|declined the trade/.test(l))).toBe(true);
  });

  it('the proposer can cancel while the bot is still thinking', () => {
    tradeSession(); offer();
    fireEvent.click(screen.getByText('Cancel offer'));
    const s = read().state;
    expect(s.phase).toBe('roll');
    expect(s.log.at(-1)).toBe('Tunde cancelled the trade');
  });

  it('shows the engine’s reason when an offer is not allowed', () => {
    tradeSession();
    render(<Game />);
    fireEvent.click(screen.getByText('Propose trade'));
    fireEvent.change(screen.getByLabelText('You give: cash from Tunde'), { target: { value: '99999' } });
    fireEvent.click(screen.getByText('Send offer'));
    expect(screen.getByRole('alert').textContent).toMatch(/does not have that much cash/);
    expect(read().state.phase).toBe('roll');
  });

  it('shows a card for tax when a human lands on it, then carries on', () => {
    let seed = 1;
    for (; seed < 2000; seed++) { const s = reduce(createGame(['Tunde', 'Bisi'], seed), { type: 'ROLL' }); if (s.players[0]!.pos === 4) break; }
    window.localStorage.setItem(KEY, JSON.stringify({ seats: [{ name: 'Tunde', color: '#0B6B3A', bot: null }, { name: 'Bisi', color: '#D4468B', bot: 'balanced' }], state: createGame(['Tunde', 'Bisi'], seed) }));
    render(<Game />);
    fireEvent.click(screen.getByText('Roll dice'));
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('Income tax');
    expect(dialog.textContent).toContain('−₦200');
    fireEvent.click(screen.getByText('Okay'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('End turn')).toBeTruthy();
  });

  it('does not interrupt the human for a bot’s events', () => {
    window.localStorage.setItem(KEY, JSON.stringify({ seats: [{ name: 'Tunde', color: '#0B6B3A', bot: null }, { name: 'Bisi', color: '#D4468B', bot: 'aggressive' }], state: createGame(['Tunde', 'Bisi'], 8) }));
    render(<Game />);
    const click = (re: RegExp) => { const b = screen.queryAllByRole('button').find((x) => re.test(x.textContent ?? '') && !(x as HTMLButtonElement).disabled); if (b) { fireEvent.click(b); return true; } return false; };
    for (let n = 0; n < 600 && read().state.round < 6 && read().state.phase !== 'over'; n++) {
      const dlg = screen.queryByRole('dialog');
      if (dlg) { expect(dlg.textContent).toMatch(/Tunde/); click(/^(Okay|Continue|Collect)$/); continue; }
      if (!(click(/^Roll/) || click(/^Buy/) || click(/^End turn/) || click(/^Pass$/) || click(/^Pay ₦/) || click(/^Reject/) || click(/^Declare/))) act(() => { vi.advanceTimersByTime(900); });
    }
    expect(read().state.round >= 6 || read().state.phase === 'over').toBe(true);
  });
});
