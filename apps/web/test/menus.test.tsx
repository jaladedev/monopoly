// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGame } from '@lagos/engine';
import type { Session } from '@/lib/session';

const push = vi.fn();
const back = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, back }) }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import Game from '@/components/Game';
import HomeScreen, { ago } from '@/components/screens/Home';
import { AccessPage, LanguagePage, SettingsPage } from '@/components/screens/Prefs';
import { TutorialPage } from '@/components/screens/Tutorial';
import { RulesPage } from '@/components/screens/Rules';
import Setup from '@/app/setup/page';
import { loadSettings } from '@/lib/settings';

const SKEY = 'lagos-tycoon:session:v1';
const humans = (): Session => ({ seats: [{ name: 'Tunde', color: '#0B6B3A', bot: null }, { name: 'Bisi', color: '#D4468B', bot: 'balanced' }], state: createGame(['Tunde', 'Bisi'], 5) });

beforeEach(() => { window.localStorage.clear(); window.sessionStorage.clear(); push.mockClear(); back.mockClear(); vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('pause and log', () => {
  it('Menu pauses the game, stops the bots, and Resume returns to the board', () => {
    const s = humans(); s.state.turn = 1; // the bot is up
    window.localStorage.setItem(SKEY, JSON.stringify(s));
    render(<Game />);
    fireEvent.click(screen.getByText('Menu'));
    expect(screen.getByText('Paused')).toBeTruthy();
    const before = window.localStorage.getItem(SKEY);
    act(() => { vi.advanceTimersByTime(5000); });
    expect(window.localStorage.getItem(SKEY)).toBe(before); // bot did not move while paused
    fireEvent.click(screen.getByText('Resume'));
    expect(screen.getByText('Menu')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(900); });
    expect(window.localStorage.getItem(SKEY)).not.toBe(before); // bot moves again
  });

  it('shows the game log newest first and goes back to the pause menu', () => {
    const s = humans(); s.state.log = ['Tunde rolled 8', 'Bisi paid ₦200 income tax'];
    window.localStorage.setItem(SKEY, JSON.stringify(s));
    render(<Game />);
    fireEvent.click(screen.getByText('Menu'));
    fireEvent.click(screen.getByText('Game log'));
    const items = screen.getAllByText(/rolled 8|income tax/).map((e) => e.textContent);
    expect(items).toEqual(['Bisi paid ₦200 income tax', 'Tunde rolled 8']);
    fireEvent.click(screen.getByText('Back to game'));
    expect(screen.getByText('Paused')).toBeTruthy();
  });

  it('Leave game goes home and keeps the save', () => {
    window.localStorage.setItem(SKEY, JSON.stringify(humans()));
    render(<Game />);
    fireEvent.click(screen.getByText('Menu'));
    fireEvent.click(screen.getByText('Leave game'));
    expect(push).toHaveBeenCalledWith('/');
    expect(window.localStorage.getItem(SKEY)).not.toBeNull();
  });
});

describe('home, splash and resume', () => {
  it('shows the splash once, then home', () => {
    render(<HomeScreen />);
    expect(screen.getByText('Loading board…')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(1300); });
    expect(screen.getByText('Pass and play')).toBeTruthy();
  });

  it('offers Resume for a saved game, and Start new game clears it', () => {
    window.sessionStorage.setItem('lagos-tycoon:splash-seen', '1');
    window.localStorage.setItem(SKEY, JSON.stringify(humans()));
    render(<HomeScreen />);
    expect(screen.getByText('Resume your game?')).toBeTruthy();
    expect(screen.getByText('Your cash')).toBeTruthy();
    fireEvent.click(screen.getByText('Start new game'));
    expect(window.localStorage.getItem(SKEY)).toBeNull();
    expect(push).toHaveBeenCalledWith('/setup');
  });

  it('words the saved time', () => {
    expect(ago(1_000, 1_000 + 2 * 3600_000)).toBe('Saved 2 hours ago');
    expect(ago(1_000, 1_000 + 60_000)).toBe('Saved 1 minute ago');
    expect(ago(undefined, 0)).toBe('Saved on this phone');
  });
});

describe('preferences', () => {
  it('Settings, Language and Accessibility save only when Save is tapped', () => {
    render(<AccessPage />);
    fireEvent.click(screen.getByRole('switch', { name: 'Larger text' }));
    expect(loadSettings().largeText).toBe(false);
    fireEvent.click(screen.getByText('Save'));
    expect(loadSettings().largeText).toBe(true);
    expect(document.documentElement.dataset.largeText).toBe('on');
    expect(back).toHaveBeenCalled();
    cleanup();
    render(<LanguagePage />);
    fireEvent.click(screen.getByRole('radio', { name: /Pidgin/ }));
    fireEvent.click(screen.getByText('Save'));
    expect(loadSettings().language).toBe('pcm');
    cleanup();
    render(<SettingsPage />);
    expect(screen.getByRole('switch', { name: 'Vibration' }).getAttribute('aria-checked')).toBe('true');
  });

  it('Cancel leaves settings untouched', () => {
    render(<AccessPage />);
    fireEvent.click(screen.getByRole('switch', { name: 'Reduce motion' }));
    fireEvent.click(screen.getByText('Cancel'));
    expect(loadSettings().reduceMotion).toBe(false);
  });

  it('ignores junk in saved settings', () => {
    window.localStorage.setItem('lagos-tycoon:settings:v1', JSON.stringify({ language: 'xx', sound: 'yes', largeText: true }));
    const s = loadSettings();
    expect(s.language).toBe('en'); expect(s.sound).toBe(true); expect(s.largeText).toBe(true);
  });

  it('colour-blind setting draws patterns on the board', () => {
    window.localStorage.setItem('lagos-tycoon:settings:v1', JSON.stringify({ colourBlind: true }));
    window.localStorage.setItem(SKEY, JSON.stringify(humans()));
    const { container } = render(<Game />);
    expect(container.querySelectorAll('pattern').length).toBe(8);
  });
});

describe('tutorial, rules and bot picker', () => {
  it('walks four steps then goes home; Skip also goes home', () => {
    render(<TutorialPage />);
    expect(screen.getByText('Quick start · 1 of 4')).toBeTruthy();
    for (let i = 0; i < 3; i++) fireEvent.click(screen.getByText('Next'));
    expect(screen.getByText('Last one standing')).toBeTruthy();
    fireEvent.click(screen.getByText('Let’s play'));
    expect(push).toHaveBeenCalledWith('/');
    cleanup(); push.mockClear();
    render(<TutorialPage />);
    fireEvent.click(screen.getByText('Skip'));
    expect(push).toHaveBeenCalledWith('/');
  });

  it('Rules shows this game’s jackpot setting and engine figures', () => {
    const s = humans(); s.state.rules.jackpot = true;
    window.localStorage.setItem(SKEY, JSON.stringify(s));
    render(<RulesPage />);
    expect(screen.getByText('On')).toBeTruthy();
    expect(screen.getByText(/Pay ₦50/)).toBeTruthy();
  });

  it('Setup: tapping a bot opens Bot difficulty, Save applies, Cancel keeps a human', () => {
    render(<Setup />);
    fireEvent.click(screen.getByLabelText(/Chidi is Bot · Cautious/));
    expect(screen.getByText('Pick how Chidi plays.')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /Aggressive/ }));
    fireEvent.click(screen.getByText('Save'));
    expect(screen.getByLabelText(/Chidi is Bot · Aggressive/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/Tunde is Human/));
    fireEvent.click(screen.getByText('Cancel'));
    expect(screen.getByLabelText(/Tunde is Human/)).toBeTruthy();
  });
});
