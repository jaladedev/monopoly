// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOARD, createGame, groupMembers } from '@lagos/engine';
import type { GameState } from '@lagos/engine';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { EventCard } from '@/components/EventCard';
import { GameOverScreen } from '@/components/screens/GameOver';
import { BuildScreen, DeedScreen, PortfolioScreen } from '@/components/screens/Property';
import { DEFAULT_SETTINGS, saveSettings } from '@/lib/settings';
import { holdingSummary, levelText } from '@/lib/property';
import { makeT } from '@/lib/i18n';
import type { Lang } from '@/lib/settings';

const setLang = (language: Lang) => saveSettings({ ...DEFAULT_SETTINGS, language });
beforeEach(() => window.localStorage.clear());
afterEach(cleanup);
const noop = () => {};

const propIndex = BOARD.findIndex((s) => s.kind === 'prop');
const group = BOARD[propIndex]!.group!;
/** A game where seat 0 owns the whole first colour set. */
function owner(): GameState {
  const s = createGame(['Tunde', 'Bisi'], 3);
  for (const i of groupMembers(group)) s.holdings[i] = { owner: 0, houses: 0, mortgaged: false };
  return s;
}
const portfolio = (s: GameState) => <PortfolioScreen state={s} seat={0} send={noop} toast={null} onDeed={noop} onBuild={noop} onTrade={noop} onBack={noop} />;

describe('helpers', () => {
  it('levelText and holdingSummary default to English and take a translator', () => {
    expect(levelText(0)).toBe('No houses');
    expect(levelText(2)).toBe('2 houses');
    expect(levelText(2, makeT('ha'))).toBe('Gidaje 2');
    const s = owner();
    expect(holdingSummary(s, propIndex)).toMatch(/^Rent ₦\d+ · Full set$/);
    expect(holdingSummary(s, propIndex, makeT('pcm'))).toMatch(/^Rent ₦\d+ · Full set$/);
    expect(holdingSummary(s, propIndex, makeT('yo'))).toMatch(/Ẹgbẹ́ tó pé$/);
    s.holdings[propIndex]!.mortgaged = true;
    expect(holdingSummary(s, propIndex, makeT('ig'))).toBe('Edebere n’ụgwọ · enweghị ụgwọ ụlọ');
  });
});

describe('Property screens', () => {
  it('My properties stays English by default', () => {
    render(portfolio(owner()));
    expect(screen.getByRole('heading', { name: 'My properties' })).toBeTruthy();
    expect(screen.getByText(/properties · Net worth/)).toBeTruthy();
  });
  it('My properties in Hausa, with the count and net worth filled in', async () => {
    setLang('ha');
    render(portfolio(owner()));
    expect(await screen.findByRole('heading', { name: 'Kadarorina' })).toBeTruthy();
    expect(screen.getByText(/^Kadarori \d+ · Jimillar dukiya ₦/)).toBeTruthy();
  });
  it('the set hint names the colour in the chosen language', async () => {
    setLang('pcm');
    const s = owner(); const last = groupMembers(group).at(-1)!;
    delete s.holdings[last];
    render(portfolio(s));
    expect(await screen.findByText(/^Get all \d+ \w[\w ]* streets before you fit build\. You short by 1\.$/)).toBeTruthy();
  });
  it('the title deed and build screens in Yorùbá', async () => {
    setLang('yo');
    const a = render(<DeedScreen state={owner()} seat={0} send={noop} toast={null} square={propIndex} onBuild={noop} onBack={noop} />);
    expect(await screen.findByText('ÌWÉ Ẹ̀RÍ OHUN-ÌNÍ')).toBeTruthy();
    expect(screen.getByText('Iye ilé')).toBeTruthy();
    a.unmount();
    render(<BuildScreen state={owner()} seat={0} send={noop} toast={null} group={group} onBack={noop} />);
    expect(await screen.findByText('Kọ́lé ní déédé jákèjádò ẹgbẹ́ náà. Ilé 4 ni púpọ̀ jù, lẹ́yìn náà hótẹ́ẹ̀lì.')).toBeTruthy();
  });
});

describe('Game over and event cards', () => {
  const over = (): GameState => { const s = createGame(['Tunde', 'Bisi'], 3); s.phase = 'over'; s.winner = 0; s.round = 12; s.players[1]!.bankrupt = true; s.players[1]!.bankruptRound = 12; return s; };
  it('Game over in English and in Igbo', async () => {
    const a = render(<GameOverScreen state={over()} colors={['#0B6B3A', '#D4468B']} bots={[false, true]} />);
    expect(screen.getByText('Tunde owns Lagos')).toBeTruthy();
    expect(screen.getByText('Bankrupt, round 12')).toBeTruthy();
    a.unmount(); cleanup();
    setLang('ig');
    render(<GameOverScreen state={over()} colors={['#0B6B3A', '#D4468B']} bots={[false, true]} />);
    expect(await screen.findByText('Tunde nwe Lagos')).toBeTruthy();
    expect(screen.getByText('Ọdịda ego, gburugburu 12')).toBeTruthy();
    expect(screen.getByText('Gwuo ọzọ')).toBeTruthy();
  });
  it('the rent, jail and bankruptcy cards in Pidgin', async () => {
    setLang('pcm');
    const s = createGame(['Tunde', 'Bisi'], 3);
    const a = render(<EventCard state={s} onClose={noop} event={{ kind: 'rent', seat: 0, place: 'Yaba', owner: 'Bisi', amount: 40, balance: 460 }} />);
    expect(await screen.findByRole('dialog', { name: 'Rent don reach' })).toBeTruthy();
    expect(screen.getByText('Tunde land for Bisi property')).toBeTruthy();
    expect(screen.getByText('Dem pay Bisi')).toBeTruthy();
    a.unmount();
    const b = render(<EventCard state={s} onClose={noop} event={{ kind: 'jail', seat: 0 }} />);
    expect(await screen.findByText('Tunde dey go jail')).toBeTruthy();
    b.unmount();
    render(<EventCard state={s} onClose={noop} event={{ kind: 'bankrupt', seat: 0, to: null, owed: 300, cash: 20, properties: 3, left: 1 }} />);
    expect(await screen.findByText('Tunde don bankrupt')).toBeTruthy();
    expect(screen.getByText('E no fit pay ₦300 wey e owe di bank.')).toBeTruthy();
    expect(screen.getByText('Properties go back to di bank')).toBeTruthy();
  });
  it('the Go card stays English by default', () => {
    render(<EventCard state={createGame(['Tunde', 'Bisi'], 3)} onClose={noop} event={{ kind: 'go', seat: 0, amount: 200, balance: 1700, round: 3 }} />);
    expect(screen.getAllByText('Tunde passed GO').length).toBeGreaterThan(0);
    expect(screen.getByText('Salary collected from the bank.')).toBeTruthy();
  });
});
