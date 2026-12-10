'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '@/lib/settings';
import type { Lang, Settings } from '@/lib/settings';

/** Draft-then-Save, as in the design: nothing changes until Save is tapped. */
function usePrefsDraft(): [Settings, (p: Partial<Settings>) => void, () => void] {
  const router = useRouter();
  const [draft, setDraft] = useState<Settings>(DEFAULT_SETTINGS);
  useEffect(() => { setDraft(loadSettings()); }, []);
  const save = () => { saveSettings(draft); router.back(); };
  return [draft, (p) => setDraft((d) => ({ ...d, ...p })), save];
}

function Switch({ label, note, on, onChange }: { label: string; note?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="row">
      <span style={{ flex: 1, fontSize: 15 }}>{label}{note && <span className="sub">{note}</span>}</span>
      <button className="toggle" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />
    </div>
  );
}

function Shell({ title, intro, onSave, children }: { title: string; intro?: string; onSave: () => void; children: ReactNode }) {
  const router = useRouter();
  return (
    <main className="screen light" style={{ paddingTop: 44 }}>
      <h1>{title}</h1>
      {intro && <p>{intro}</p>}
      {children}
      <div className="btns spacer">
        <button className="btn ghost" onClick={() => router.back()}>Cancel</button>
        <button className="btn orange" onClick={onSave}>Save</button>
      </div>
    </main>
  );
}

export function SettingsPage() {
  const [s, set, save] = usePrefsDraft();
  const LABEL: Record<Lang, string> = { en: 'English', pcm: 'Pidgin', yo: 'Yorùbá', ig: 'Igbo', ha: 'Hausa' };
  return (
    <Shell title="Settings" intro="Saved on this phone. They apply the next time a screen opens." onSave={save}>
      <div className="card">
        <Switch label="Sound" note="Sound effects are not in the game yet" on={s.sound} onChange={(v) => set({ sound: v })} />
        <Switch label="Vibration" on={s.vibration} onChange={(v) => set({ vibration: v })} />
        <Link href="/language" className="row" style={{ color: 'inherit', textDecoration: 'none' }}>
          <span style={{ flex: 1, fontSize: 15 }}>Language</span><b>{LABEL[s.language]} ›</b>
        </Link>
        <Link href="/access" className="row" style={{ color: 'inherit', textDecoration: 'none' }}>
          <span style={{ flex: 1, fontSize: 15 }}>Accessibility</span><b>›</b>
        </Link>
        <Link href="/rules" className="row" style={{ color: 'inherit', textDecoration: 'none' }}>
          <span style={{ flex: 1, fontSize: 15 }}>House rules</span><b>›</b>
        </Link>
      </div>
    </Shell>
  );
}

const LANGS: { id: Lang; name: string; note: string }[] = [
  { id: 'en', name: 'English', note: 'Default' },
  { id: 'pcm', name: 'Pidgin', note: 'Naija style' },
  { id: 'yo', name: 'Yorùbá', note: '' },
  { id: 'ig', name: 'Igbo', note: '' },
  { id: 'ha', name: 'Hausa', note: '' },
];

export function LanguagePage() {
  const [s, set, save] = usePrefsDraft();
  return (
    <Shell title="Language" intro="Only English is translated so far. Your pick is saved for when the others arrive." onSave={save}>
      <div className="card" role="radiogroup" aria-label="Language">
        {LANGS.map((l) => (
          <button key={l.id} role="radio" aria-checked={s.language === l.id} className="row lang" onClick={() => set({ language: l.id })}>
            <span style={{ flex: 1, textAlign: 'left', fontSize: 15 }}><b>{l.name}</b>{l.note && <span className="sub">{l.note}</span>}</span>
            <span className="radio" aria-hidden="true" />
          </button>
        ))}
      </div>
    </Shell>
  );
}

export function AccessPage() {
  const [s, set, save] = usePrefsDraft();
  return (
    <Shell title="Accessibility" onSave={save}>
      <div className="card">
        <Switch label="Larger text" on={s.largeText} onChange={(v) => set({ largeText: v })} />
        <Switch label="Colour-blind-safe groups" note="Adds a pattern to each colour group on the board" on={s.colourBlind} onChange={(v) => set({ colourBlind: v })} />
        <Switch label="Reduce motion" note="Dice and tokens jump instead of moving" on={s.reduceMotion} onChange={(v) => set({ reduceMotion: v })} />
        <Switch label="Screen reader hints" on={s.readerHints} onChange={(v) => set({ readerHints: v })} />
        <Switch label="Haptics" note="Short buzz when dice land" on={s.haptics} onChange={(v) => set({ haptics: v })} />
        <Switch label="Data saver" note="Online play: smaller game updates and a slower room list. Applies the next time you join a room" on={s.dataSaver} onChange={(v) => set({ dataSaver: v })} />
      </div>
    </Shell>
  );
}
