import { useEffect, useRef } from 'react';
import { QUICK_CHATS } from '@lagos/engine';
import type { ChatMsg } from '@lagos/engine';
import { useT } from '@/lib/use-t';
import type { Key } from '@/lib/i18n';

/** The emoji replies are the same in every language; the word replies have a translation by position in QUICK_CHATS. */
const WORDS: Partial<Record<number, Key>> = { 3: 'chat.q3', 4: 'chat.q4', 5: 'chat.q5' };

/** Table talk (online games): quick replies only, so there is nothing to type or moderate. */
export function ChatScreen({ chat, me, onSend, onClose }: { chat: ChatMsg[]; me: number | null; onSend: (q: number) => void; onClose: () => void }) {
  const t = useT();
  const say = (q: number) => (WORDS[q] ? t(WORDS[q]!) : QUICK_CHATS[q]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }); }, [chat.length]);
  const bubble = { borderRadius: 16, padding: '10px 14px', fontSize: 15 };
  return (
    <main className="screen dark" aria-label={t('chat.title')}>
      <h1 style={{ marginTop: 10 }}>{t('chat.title')}</h1>
      <div role="log" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1, marginTop: 6, overflowY: 'auto' }}>
        {chat.length === 0 && <p>{t('chat.empty')}</p>}
        {chat.map((m, i) => {
          const mine = m.from === me;
          return (
            <div key={`${m.at}-${i}`} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '78%' }}>
              <p style={{ fontSize: 11, margin: '0 6px 3px', textAlign: mine ? 'right' : 'left' }}>{mine ? t('chat.you') : m.name}</p>
              <div style={{ ...bubble, background: mine ? '#F28C28' : '#fff', color: '#14201A' }}>{say(m.q)}</div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {QUICK_CHATS.map((_, q) => (
          <button key={q} className="chip" style={{ fontSize: 14, padding: '10px 14px' }} onClick={() => onSend(q)}>{say(q)}</button>
        ))}
      </div>
      <button className="btn orange" onClick={onClose}>{t('chat.close')}</button>
    </main>
  );
}
