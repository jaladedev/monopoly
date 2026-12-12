// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOARD, INCOME_TAX_INDEX, createGame } from '@lagos/engine';
import type { GameState } from '@lagos/engine';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import Setup from '@/app/setup/page';
import { JoinScreen, LobbyScreen, NewHostScreen, OfflineNotice, OnlineScreen, RoomProblem } from '@/components/screens/Online';
import { AuctionScreen, BuyScreen, JailScreen, RaiseCashScreen, TaxScreen, TradeReviewScreen } from '@/components/screens/Decisions';
import { DEFAULT_SETTINGS, saveSettings } from '@/lib/settings';
import type { Lang } from '@/lib/settings';

const setLang = (language: Lang) => saveSettings({ ...DEFAULT_SETTINGS, language });
const game = (): GameState => createGame(['Tunde', 'Bisi'], 3);
const propIndex = BOARD.findIndex((s) => s.kind === 'prop');
beforeEach(() => window.localStorage.clear());
afterEach(cleanup);
const noop = () => {};

describe('Setup, Online and Join', () => {
  it('Setup in Pidgin: heading, default bot label and the options', async () => {
    setLang('pcm');
    render(<Setup />);
    expect(await screen.findByRole('heading', { name: 'Who dey play?' })).toBeTruthy();
    expect(screen.getByText('Bot · Dey careful')).toBeTruthy();
    expect(screen.getByText('Money wey you go start with')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start game' })).toBeTruthy();
  });
  it('Setup stays in English by default', () => {
    render(<Setup />);
    expect(screen.getByRole('heading', { name: 'Who’s playing?' })).toBeTruthy();
    expect(screen.getByText('Bot · Cautious')).toBeTruthy();
  });
  it('Play online in Yorùbá', async () => {
    setLang('yo');
    render(<OnlineScreen />);
    expect(await screen.findByRole('heading', { name: 'Ṣeré lórí íńtánẹ́ẹ̀tì' })).toBeTruthy();
  });
  it('Join in Hausa', async () => {
    setLang('ha');
    render(<JoinScreen />);
    expect(await screen.findByRole('heading', { name: 'Shiga wasa' })).toBeTruthy();
    expect(screen.getByText('ko ka rubuta lambar ɗaki')).toBeTruthy();
  });
  it('the room problem, offline notice and new host screens in Igbo', async () => {
    setLang('ig');
    const a = render(<RoomProblem error={{ t: 'error', code: 'not_found', message: '' }} code="K7M2QX" />);
    expect(await screen.findByRole('heading', { name: 'Ahụghị ụlọ ahụ' })).toBeTruthy();
    a.unmount();
    const b = render(<OfflineNotice name="Bisi" until={Date.now() + 90_000} isHost onBot={noop} />);
    expect(await screen.findByText('Na-echere Bisi ka o gwuo.')).toBeTruthy();
    b.unmount();
    render(<NewHostScreen previous="Bisi" onClose={noop} />);
    expect(await screen.findByText('Bisi apụọla, ya mere ịkwado ahụ bịakwutere gị. Egwuregwu na-aga n’ihu.')).toBeTruthy();
  });
  it('the lobby in Yorùbá names the player count and the ready state', async () => {
    setLang('yo');
    const lobby = { code: 'K7M2QX', max: 6, members: [{ id: 1, name: 'Tunde', color: '#0B6B3A', ready: true, host: true }, { id: 2, name: 'Bisi', color: '#D4468B', ready: false, host: false }] };
    render(<LobbyScreen lobby={lobby as never} me={1} reconnecting={false} problem={null} onReady={noop} onStart={noop} onLeave={noop} />);
    expect(await screen.findByRole('heading', { name: 'Gbàlejò ìṣeré' })).toBeTruthy();
    expect(screen.getByText('Ń dúró de Bisi láti ṣetán.')).toBeTruthy();
    expect(screen.getByText('Tunde (ìwọ) (olùgbàlejò)')).toBeTruthy();
  });
});

describe('decision screens', () => {
  it('Buy in Pidgin, with the price and your cash filled in', async () => {
    setLang('pcm');
    const s = game(); s.players[0]!.pos = propIndex; s.phase = 'buy';
    render(<BuyScreen state={s} seat={0} send={noop} />);
    expect(await screen.findByText('Tunde land for')).toBeTruthy();
    expect(screen.getByText('Send am go auction')).toBeTruthy();
  });
  it('Buy stays English by default', () => {
    const s = game(); s.players[0]!.pos = propIndex; s.phase = 'buy';
    render(<BuyScreen state={s} seat={0} send={noop} />);
    expect(screen.getByText('Tunde landed on')).toBeTruthy();
    expect(screen.getByText('Send to auction')).toBeTruthy();
  });
  it('Jail in Hausa and Tax in Igbo', async () => {
    setLang('ha');
    const s = game(); s.players[0]!.inJail = true; s.players[0]!.jailTurns = 1;
    const a = render(<JailScreen state={s} seat={0} send={noop} onManage={noop} />);
    expect(await screen.findByText('An tsare ka a Alausa')).toBeTruthy();
    expect(screen.getByText('Tunde · juyi 2 cikin 3 a kurkuku. Zaɓi yadda za ka fita.')).toBeTruthy();
    a.unmount(); cleanup();
    setLang('ig');
    const t = game(); t.players[0]!.pos = INCOME_TAX_INDEX; t.phase = 'tax';
    render(<TaxScreen state={t} seat={0} send={noop} />);
    expect(await screen.findByRole('heading', { name: 'Ụtụ isi ego nweta' })).toBeTruthy();
  });
  it('Auction in Yorùbá', async () => {
    setLang('yo');
    const s = game(); s.phase = 'auction';
    s.auction = { square: propIndex, high: 0, highBidder: null, toAct: 0, passed: [] };
    render(<AuctionScreen state={s} colors={['#0B6B3A', '#D4468B']} bots={[false, false]} send={noop} />);
    expect(await screen.findByText('Kò tíì sí ìdíyelé')).toBeTruthy();
    expect(screen.getAllByText('Fò ó').length).toBeGreaterThan(0);
  });
  it('Raise cash in Pidgin names the bank', async () => {
    setLang('pcm');
    const s = game(); s.phase = 'debt'; s.players[0]!.cash = 10;
    s.debt = { amount: 200, to: null, resume: 'roll' };
    render(<RaiseCashScreen state={s} seat={0} send={noop} />);
    expect(await screen.findByText(/Tunde, you owe di bank/)).toBeTruthy();
  });
  it('Trade review puts the timer inside the translated sentence', async () => {
    setLang('ha');
    const s = game(); s.phase = 'trade';
    s.trade = { from: 0, to: 1, give: { squares: [], cash: 100, jailCards: 0 }, get: { squares: [], cash: 0, jailCards: 0 }, resume: 'roll' };
    render(<TradeReviewScreen state={s} bots={[false, false]} send={noop} onEdit={noop} />);
    expect(await screen.findByRole('heading', { name: 'Yi musaya da Tunde' })).toBeTruthy();
    const timer = screen.getByRole('timer');
    expect(timer.textContent).toMatch(/^\d+:\d\d$/);
    expect(timer.parentElement!.textContent).toMatch(/Tayin yana aiki na \d+:\d\d\./);
    await act(async () => {});
  });
});
