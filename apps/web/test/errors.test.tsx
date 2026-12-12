// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { SigninScreen } from '@/components/screens/Signin';
import { RoomProblem } from '@/components/screens/Online';
import { AuthError, requestCode, verifyCode } from '@/lib/auth';
import { roomErrorText } from '@/lib/errors';
import { makeT } from '@/lib/i18n';
import { useRoom } from '@/lib/online';
import { DEFAULT_SETTINGS, saveSettings } from '@/lib/settings';
import type { Lang } from '@/lib/settings';

const LANGS: Lang[] = ['en', 'pcm', 'yo', 'ig', 'ha'];
beforeEach(() => window.localStorage.clear());
afterEach(() => { cleanup(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('roomErrorText', () => {
  it.each(LANGS)('%s: every code has its own text, and an unknown code never shows server English', (lang) => {
    const t = makeT(lang);
    const codes = ['not_your_turn', 'not_host', 'need_players', 'unknown_member'];
    expect(new Set(codes.map((c) => roomErrorText(t, c))).size).toBe(codes.length);
    expect(roomErrorText(t, 'not_ready', { waiting: 'Amaka' })).toContain('Amaka');
    expect(roomErrorText(t, 'started', { gameRunning: true })).toBe(t('err.started'));
    expect(roomErrorText(t, 'started', { gameRunning: false })).toBe(t('err.noGame'));
    expect(roomErrorText(t, 'bad_request')).toBe(t('err.generic'));
    expect(roomErrorText(t, 'something_new')).toBe(t('err.generic'));
  });
  it('room problem screen uses the translation, not the server text', () => {
    saveSettings({ ...DEFAULT_SETTINGS, language: 'yo' });
    render(<RoomProblem code="KQ7M2X" error={{ t: 'error', code: 'not_host', message: 'Only the host can do that.' }} />);
    expect(screen.getByText(makeT('yo')('err.notHost'))).toBeTruthy();
    expect(screen.queryByText('Only the host can do that.')).toBeNull();
  });
});

describe('sign-in errors', () => {
  const json = (data: unknown, status: number) => new Response(JSON.stringify(data), { status });
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://demo.supabase.co'); vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon');
  });
  const failWith = (status: number, body: unknown = {}) => vi.stubGlobal('fetch', vi.fn(async () => json(body, status)));

  it('carries the key of the translation, and keeps its English message', async () => {
    failWith(403, { error_code: 'otp_expired' });
    const e = await verifyCode('a@b.co', '123456').catch((x) => x);
    expect(e).toBeInstanceOf(AuthError);
    expect([e.key, e.message]).toEqual(['auth.expired', 'That code has expired. Ask for a new one.']);
    failWith(429); expect((await requestCode('a@b.co').catch((x) => x)).key).toBe('auth.rate');
    failWith(500); expect((await requestCode('a@b.co').catch((x) => x)).key).toBe('auth.server');
    failWith(400); expect((await requestCode('a@b.co').catch((x) => x)).key).toBe('auth.failed');
    expect((await requestCode('nope').catch((x) => x)).key).toBe('auth.email');
    expect((await verifyCode('a@b.co', '12').catch((x) => x)).key).toBe('auth.digits');
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    expect((await requestCode('a@b.co').catch((x) => x)).key).toBe('auth.network');
  });

  it.each(['pcm', 'yo', 'ig', 'ha'] as const)('%s: a wrong code shows in the player’s language', async (lang) => {
    saveSettings({ ...DEFAULT_SETTINGS, language: lang });
    vi.stubGlobal('fetch', vi.fn(async (u: string) => (u.endsWith('/otp') ? json({}, 200) : json({ error_code: 'otp_expired' }, 403))));
    const t = makeT(lang);
    render(<SigninScreen />);
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'a@b.co' } });
    await act(async () => { fireEvent.click(screen.getByText(t('signin.continue'))); });
    fireEvent.change(await screen.findByPlaceholderText('123456'), { target: { value: '111111' } });
    await act(async () => { fireEvent.click(screen.getByText(t('signin.signIn'))); });
    expect((await screen.findByRole('alert')).textContent).toBe(t('auth.expired'));
  });
});

/** A WebSocket we can drive by hand. */
class FakeSocket {
  static all: FakeSocket[] = [];
  static OPEN = 1;
  readyState = 1; sent: string[] = [];
  onopen: (() => void) | null = null; onmessage: ((e: { data: string }) => void) | null = null; onclose: (() => void) | null = null;
  constructor(public url: string) { FakeSocket.all.push(this); }
  send(s: string) { this.sent.push(s); }
  close() { this.readyState = 3; }
  say(m: unknown) { act(() => this.onmessage?.({ data: JSON.stringify(m) })); }
}

describe('room connection', () => {
  beforeEach(() => { FakeSocket.all = []; vi.stubGlobal('WebSocket', FakeSocket); });
  const open = () => { const hook = renderHook(() => useRoom('KQ7M2X', 'Tunde')); const ws = FakeSocket.all[0]!; act(() => ws.onopen?.()); return { hook, ws }; };
  const lobby = (ready: boolean) => ({ t: 'lobby', lobby: { code: 'KQ7M2X', max: 6, started: false, members: [
    { id: 1, name: 'Tunde', color: '#0B6B3A', ready: true, connected: true, host: true },
    { id: 2, name: 'Amaka', color: '#D4468B', ready, connected: true, host: false }] } });

  it('a closed door before we are in is final', () => {
    const { hook, ws } = open();
    ws.say({ t: 'error', code: 'full', message: 'This room is full.' });
    expect(hook.result.current.fatal?.code).toBe('full');
  });

  it('the same codes after we are in are only a problem to show, in our language (a double tap on Start must not eject the host)', () => {
    saveSettings({ ...DEFAULT_SETTINGS, language: 'ha' });
    const { hook, ws } = open();
    ws.say({ t: 'welcome', id: 1, token: 'tok' });
    ws.say(lobby(false));
    ws.say({ t: 'error', code: 'not_ready', message: 'Amaka is not ready yet.' });
    expect(hook.result.current.problem).toBe(makeT('ha')('err.notReady', { name: 'Amaka' }));
    ws.say({ t: 'error', code: 'started', message: 'The game has already started.' });
    expect(hook.result.current.fatal).toBeNull();
    expect(hook.result.current.problem).toBe(makeT('ha')('err.noGame'));
    expect(hook.result.current.me).toBe(1);
  });

  it('the next lobby or game update clears the problem', () => {
    const { hook, ws } = open();
    ws.say({ t: 'welcome', id: 1, token: 'tok' });
    ws.say({ t: 'error', code: 'not_host', message: 'x' });
    expect(hook.result.current.problem).toBe(makeT('en')('err.notHost'));
    ws.say(lobby(true));
    expect(hook.result.current.problem).toBeNull();
  });
});
