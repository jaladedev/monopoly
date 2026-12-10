// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QUICK_CHATS, createGame } from '@lagos/engine';
import type { Action, PublicLobby } from '@lagos/engine';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import Game from '@/components/Game';
import { LobbyScreen, NewHostScreen, OnlineScreen, PublicRooms, RoomProblem } from '@/components/screens/Online';
import { cleanCode, codeFromScan, isCode, makeCode } from '@/lib/online';

afterEach(cleanup);

describe('room codes', () => {
  it('makes codes the server accepts, without look-alike characters', () => {
    for (let i = 0; i < 200; i++) { const c = makeCode(); expect(c).toMatch(/^[A-Z0-9]{6}$/); expect(c).not.toMatch(/[01OI]/); }
  });
  it('cleans typed codes and reads them from QR links', () => {
    expect(cleanCode(' kq7-m2x9 ')).toBe('KQ7M2X');
    expect(isCode('KQ7M2X')).toBe(true);
    expect(isCode('KQ7M2')).toBe(false);
    expect(codeFromScan('https://lagos.example/join?code=kq7m2x')).toBe('KQ7M2X');
    expect(codeFromScan('KQ7M2X')).toBe('KQ7M2X');
    expect(codeFromScan('https://example.com/other')).toBeNull();
    expect(codeFromScan('hello world')).toBeNull();
  });
});

const lobby = (over: Partial<PublicLobby> = {}): PublicLobby => ({
  code: 'KQ7M2X', max: 6, started: false,
  members: [
    { id: 1, name: 'Tunde', color: '#0B6B3A', ready: true, connected: true, host: true },
    { id: 2, name: 'Amaka', color: '#D4468B', ready: false, connected: true, host: false },
  ],
  ...over,
});

describe('lobby screen', () => {
  const props = { reconnecting: false, problem: null, onReady: vi.fn(), onStart: vi.fn(), onLeave: vi.fn() };

  it('shows the host the code and keeps Start disabled until everyone is ready', () => {
    render(<LobbyScreen lobby={lobby()} me={1} {...props} />);
    expect(screen.getByText('KQ7M2X')).toBeTruthy();
    expect(screen.getByRole('img', { name: /QR code to join room KQ7M2X/ })).toBeTruthy();
    expect((screen.getByText('Start game') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('Waiting for Amaka to be ready.')).toBeTruthy();
  });

  it('lets the host start once all are ready, sending the chosen options', () => {
    const onStart = vi.fn();
    const l = lobby(); l.members[1]!.ready = true;
    render(<LobbyScreen lobby={l} me={1} {...props} onStart={onStart} />);
    fireEvent.click(screen.getByText('₦2,500'));
    fireEvent.click(screen.getByRole('switch', { name: 'Free Parking jackpot' }));
    fireEvent.click(screen.getByText('Start game'));
    expect(onStart).toHaveBeenCalledWith({ startCash: 2500, jackpot: true, auctionOnDecline: true, buildEvenly: true, turnSeconds: 0 });
  });

  it('gives a guest a ready toggle and no Start or options', () => {
    const onReady = vi.fn();
    render(<LobbyScreen lobby={lobby()} me={2} {...props} onReady={onReady} />);
    expect(screen.queryByText('Start game')).toBeNull();
    expect(screen.queryByText('Starting cash')).toBeNull();
    fireEvent.click(screen.getByText('I’m ready'));
    expect(onReady).toHaveBeenCalledWith(true);
  });

  it('warns while reconnecting and blocks actions', () => {
    render(<LobbyScreen lobby={lobby()} me={2} {...props} reconnecting />);
    expect(screen.getByRole('alert').textContent).toContain('Reconnecting');
    expect((screen.getByText('I’m ready') as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('room messages', () => {
  it('explains full, missing and started rooms', () => {
    const { rerender } = render(<RoomProblem code="KQ7M2X" error={{ t: 'error', code: 'full', message: '' }} />);
    expect(screen.getByText('Room is full')).toBeTruthy();
    rerender(<RoomProblem code="KQ7M2X" error={{ t: 'error', code: 'not_found', message: '' }} />);
    expect(screen.getByText('Room not found')).toBeTruthy();
    rerender(<RoomProblem code="KQ7M2X" error={{ t: 'error', code: 'started', message: '' }} />);
    expect(screen.getByText('Game already started')).toBeTruthy();
  });
  it('tells a new host and lets them dismiss it', () => {
    const close = vi.fn();
    render(<NewHostScreen onClose={close} />);
    expect(screen.getByText('You are now the host')).toBeTruthy();
    fireEvent.click(screen.getByText('Got it'));
    expect(close).toHaveBeenCalled();
  });
});

describe('online game view', () => {
  const seats = [{ name: 'Tunde', color: '#0B6B3A', bot: null }, { name: 'Amaka', color: '#D4468B', bot: null }];

  it('gives controls only to the player whose turn it is, and sends moves to the room', () => {
    const state = createGame(['Tunde', 'Amaka'], 7);
    const send = vi.fn<(a: Action) => void>();
    const { unmount } = render(<Game remote={{ state, seats, viewer: 0, send }} />);
    fireEvent.click(screen.getByText(/Roll/));
    expect(send).toHaveBeenCalledWith({ type: 'ROLL' });
    unmount();

    const other = vi.fn<(a: Action) => void>();
    render(<Game remote={{ state, seats, viewer: 1, send: other }} />);
    expect(screen.queryByText(/Roll/)).toBeNull();
    expect(screen.getByText('Tunde is playing…')).toBeTruthy();
    expect(other).not.toHaveBeenCalled();
  });

  it('offers to take the seat back when a bot is playing for the viewer', () => {
    const state = createGame(['Tunde', 'Amaka'], 7);
    const onBack = vi.fn();
    const botSeat = [{ name: 'Tunde', color: '#0B6B3A', bot: 'balanced' as const }, seats[1]!];
    render(<Game remote={{ state, seats: botSeat, viewer: 0, send: vi.fn(), onBack }} />);
    fireEvent.click(screen.getByText('Take my seat back'));
    expect(onBack).toHaveBeenCalled();
    cleanup();
    render(<Game remote={{ state, seats, viewer: 0, send: vi.fn(), onBack }} />);
    expect(screen.queryByText('Take my seat back')).toBeNull();
  });

  it('does not touch the saved pass-and-play game', () => {
    window.localStorage.clear();
    const state = createGame(['Tunde', 'Amaka'], 7);
    render(<Game remote={{ state, seats, viewer: 0, send: vi.fn() }} />);
    expect(window.localStorage.getItem('lagos-tycoon:session:v1')).toBeNull();
  });

  it('marks an offline player', async () => {
    const state = createGame(['Tunde', 'Amaka'], 7);
    await act(async () => { render(<Game remote={{ state, seats, viewer: 0, send: vi.fn(), connected: [true, false] }} />); });
    expect(screen.getByText(/Amaka \(offline\)/)).toBeTruthy();
  });
});

import { OfflineNotice } from '@/components/screens/Online';

describe('reconnect notice', () => {
  it('shows the hold countdown and lets only the host call a bot', () => {
    vi.useFakeTimers(); vi.setSystemTime(0);
    const onBot = vi.fn();
    const { rerender } = render(<OfflineNotice name="Amaka" until={272_000} isHost onBot={onBot} />);
    expect(screen.getByText('Amaka disconnected')).toBeTruthy();
    expect(screen.getByText(/held for 4:32/)).toBeTruthy();
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByText(/held for 4:30/)).toBeTruthy();
    fireEvent.click(screen.getByText('Let a bot play'));
    expect(onBot).toHaveBeenCalled();
    rerender(<OfflineNotice name="Amaka" until={272_000} isHost={false} onBot={onBot} />);
    expect(screen.queryByText('Let a bot play')).toBeNull();
    vi.useRealTimers();
  });

  it('replaces the waiting line in an online game when the player on turn is offline', () => {
    const state = createGame(['Tunde', 'Amaka'], 7);
    const seats = [{ name: 'Tunde', color: '#0B6B3A', bot: null }, { name: 'Amaka', color: '#D4468B', bot: null }];
    render(<Game remote={{ state, seats, viewer: 1, send: vi.fn(), connected: [false, true], holdUntil: [Date.now() + 60_000, null], isHost: true, onBot: vi.fn() }} />);
    expect(screen.getByText('Tunde disconnected')).toBeTruthy();
  });
});

describe('public rooms', () => {
  it('lists open rooms and joins the one tapped', async () => {
    const rooms = [{ code: 'KQ7M2X', host: 'Tunde', players: 2, max: 6 }];
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ rooms }) })));
    const onJoin = vi.fn();
    await act(async () => { render(<PublicRooms onJoin={onJoin} />); });
    expect(screen.getByText(/Tunde’s room/)).toBeTruthy();
    expect(screen.getByText('2 of 6 players')).toBeTruthy();
    fireEvent.click(screen.getByText('Join'));
    expect(onJoin).toHaveBeenCalledWith('KQ7M2X');
    vi.unstubAllGlobals();
  });

  it('shows nothing when no room is open or the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    const { container } = render(<PublicRooms onJoin={vi.fn()} />);
    await act(async () => { await Promise.resolve(); });
    expect(container.textContent).toBe('');
    vi.unstubAllGlobals();
  });

  it('has the public list switched off by default', () => {
    const push = vi.fn();
    vi.doMock('next/navigation', () => ({ useRouter: () => ({ push }) }));
    render(<OnlineScreen />);
    expect(screen.getByRole('switch', { name: 'Show my room in the public list' }).getAttribute('aria-checked')).toBe('false');
  });
});

describe('table talk', () => {
  const seats = [{ name: 'Tunde', color: '#0B6B3A', bot: null }, { name: 'Amaka', color: '#D4468B', bot: null }];
  const state = createGame(['Tunde', 'Amaka'], 7);
  const said = [{ from: 2, name: 'Amaka', q: 3, at: 1 }, { from: 1, name: 'Tunde', q: 0, at: 2 }];

  it('counts what I have not read, opens the chat, and sends a quick reply', () => {
    const onChat = vi.fn();
    render(<Game remote={{ state, seats, viewer: 0, send: vi.fn(), chat: said, me: 1, onChat }} />);
    expect(screen.getByLabelText('1 new')).toBeTruthy(); // Amaka's message; my own does not count
    fireEvent.click(screen.getByText(/^Chat/));
    expect(screen.getByText('Table talk')).toBeTruthy();
    expect(screen.getByText('Amaka')).toBeTruthy();
    expect(screen.getByText('You')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Trade?' }));
    expect(onChat).toHaveBeenCalledWith(QUICK_CHATS.indexOf('Trade?'));
    fireEvent.click(screen.getByText('Close'));
    expect(screen.queryByLabelText('1 new')).toBeNull(); // read now
  });

  it('has no chat button in games without a room', () => {
    render(<Game remote={{ state, seats, viewer: 0, send: vi.fn() }} />);
    expect(screen.queryByText(/^Chat/)).toBeNull();
  });
});
