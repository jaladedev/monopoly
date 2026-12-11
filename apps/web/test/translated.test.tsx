// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGame } from '@lagos/engine';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));
vi.mock('next/link', () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

import { Controls } from '@/components/Controls';
import { PauseScreen } from '@/components/screens/Menu';
import { LanguagePage, SettingsPage } from '@/components/screens/Prefs';
import { ProfileScreen } from '@/components/screens/Profile';
import { ResumeScreen, ago } from '@/components/screens/Home';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '@/lib/settings';
import { makeT } from '@/lib/i18n';
import type { Lang } from '@/lib/settings';

const setLang = (language: Lang) => saveSettings({ ...DEFAULT_SETTINGS, language });
beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe('screens follow the saved language', () => {
  it('stay in English with nothing saved', () => {
    render(<SettingsPage />);
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeTruthy();
  });

  it('Settings in Pidgin', async () => {
    setLang('pcm');
    render(<SettingsPage />);
    expect(await screen.findByText('Dem save am for dis phone. E go work di next time a screen open.')).toBeTruthy();
  });

  it('the turn buttons in Hausa', async () => {
    setLang('ha');
    const state = createGame(['A', 'B'], 3);
    render(<Controls state={state} seat={0} send={() => {}} onManage={() => {}} onTrade={() => {}} />);
    expect(await screen.findByText('Jefa dice')).toBeTruthy();
  });

  it('the pause menu in Yorùbá, with the name filled in', async () => {
    setLang('yo');
    const state = createGame(['Tunde', 'Bisi'], 3);
    render(<PauseScreen state={state} seat={0} canManage={false} onResume={() => {}} onLog={() => {}} onDeck={() => {}} onManage={() => {}} onLeave={() => {}} />);
    expect(await screen.findByRole('heading', { name: 'A dúró' })).toBeTruthy();
    expect(screen.getByText('Ìyípo 1 · ìgbà Tunde')).toBeTruthy();
  });

  it('Profile and the resume screen in Igbo', async () => {
    setLang('ig');
    render(<ProfileScreen />);
    expect(await screen.findByText('Onye egwuregwu ọhụrụ')).toBeTruthy();
    cleanup();
    const state = createGame(['A', 'B'], 3);
    render(<ResumeScreen session={{ seats: [{ name: 'A', color: '#0B6B3A', bot: null }, { name: 'B', color: '#D4468B', bot: 'balanced' }], state, savedAt: Date.now() - 5 * 60000 }} onNew={() => {}} />);
    expect(await screen.findByText('Echekwara nkeji 5 gara aga')).toBeTruthy();
  });

  it('the Language screen switches as soon as a language is tapped, and Save keeps it', async () => {
    render(<LanguagePage />);
    expect(await screen.findByText(/Pick the language/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /Hausa/ }));
    expect(screen.getByText(/Zaɓi harshe/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Harshe' })).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByText('Ajiye')); });
    expect(loadSettings().language).toBe('ha');
  });

  it('ago() speaks the chosen language and stays English by default', () => {
    const now = 10_000_000;
    expect(ago(now - 3 * 3600_000, now)).toBe('Saved 3 hours ago');
    expect(ago(now - 3 * 3600_000, now, makeT('pcm'))).toBe('Dem save am 3 hours ago');
    expect(ago(undefined, now, makeT('ha'))).toBe('An ajiye a wannan wayar');
  });
});
