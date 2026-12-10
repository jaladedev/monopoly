import { useEffect, useRef } from 'react';
import { QUICK_CHATS } from '@lagos/engine';
import type { ChatMsg } from '@lagos/engine';

/** Table talk (online games): quick replies only, so there is nothing to type or moderate. */
export function ChatScreen({ chat, me, onSend, onClose }: { chat: ChatMsg[]; me: number | null; onSend: (q: number) => void; onClose: () => void }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }); }, [chat.length]);
  const bubble = { borderRadius: 16, padding: '10px 14px', fontSize: 15 };
  return (
    <main className="screen dark" aria-label="Table talk">
      <h1 style={{ marginTop: 10 }}>Table talk</h1>
      <div role="log" aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1, marginTop: 6, overflowY: 'auto' }}>
        {chat.length === 0 && <p>Nothing said yet. Tap a reply below.</p>}
        {chat.map((m, i) => {
          const mine = m.from === me;
          return (
            <div key={`${m.at}-${i}`} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '78%' }}>
              <p style={{ fontSize: 11, margin: '0 6px 3px', textAlign: mine ? 'right' : 'left' }}>{mine ? 'You' : m.name}</p>
              <div style={{ ...bubble, background: mine ? '#F28C28' : '#fff', color: '#14201A' }}>{QUICK_CHATS[m.q]}</div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {QUICK_CHATS.map((t, q) => (
          <button key={t} className="chip" style={{ fontSize: 14, padding: '10px 14px' }} onClick={() => onSend(q)}>{t}</button>
        ))}
      </div>
      <button className="btn orange" onClick={onClose}>Close</button>
    </main>
  );
}
