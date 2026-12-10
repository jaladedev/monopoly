'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const STEPS = [
  { title: 'Roll and move', text: 'Roll two dice and walk that many squares.' },
  { title: 'Buy or auction', text: 'Land on free land to buy it. Skip it and everyone bids.' },
  { title: 'Collect rent', text: 'Land on someone’s land and you pay them.' },
  { title: 'Last one standing', text: 'Go bankrupt and you’re out. The richest survivor wins.' },
];

export function TutorialPage() {
  const router = useRouter();
  const [n, setN] = useState(0);
  const step = STEPS[n]!;
  const last = n === STEPS.length - 1;
  const done = () => router.push('/');
  return (
    <main className="screen dark" style={{ paddingTop: 44 }}>
      <p>Quick start · {n + 1} of {STEPS.length}</p>
      <h1>How to play</h1>
      <div className="card center" style={{ padding: '34px 20px' }} aria-live="polite">
        <div className="step-no" aria-hidden="true">{n + 1}</div>
        <h2 style={{ marginTop: 14 }}>{step.title}</h2>
        <p style={{ marginTop: 8, fontSize: 16 }}>{step.text}</p>
      </div>
      <div className="dots" aria-hidden="true">{STEPS.map((_, i) => <span key={i} className={i === n ? 'on' : ''} />)}</div>
      <div className="btns spacer">
        {!last && <button className="btn ghost" onClick={done}>Skip</button>}
        {n > 0 && <button className="btn ghost" onClick={() => setN(n - 1)}>Back</button>}
        <button className="btn orange" onClick={() => (last ? done() : setN(n + 1))}>{last ? 'Let’s play' : 'Next'}</button>
      </div>
    </main>
  );
}
