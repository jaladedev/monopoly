'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthError, authConfigured, cleanEmail, isEmail, requestCode, verifyCode } from '@/lib/auth';
import { syncProfile } from '@/lib/cloud';

/** "Save your progress": email a one-time code, type it in, and the record follows you to other phones. Guests skip it. */
export function SigninScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const run = async (job: () => Promise<void>) => {
    setBusy(true); setProblem(null);
    try { await job(); } catch (e) { setProblem(e instanceof AuthError ? e.message : 'Something went wrong. Try again.'); } finally { setBusy(false); }
  };
  const sendCode = () => run(async () => { await requestCode(email); setStep('code'); });
  const confirm = () => run(async () => { await verifyCode(email, code); await syncProfile(); router.push('/profile'); });

  if (!authConfigured()) {
    return (
      <main className="screen dark" style={{ paddingTop: 44 }} aria-label="Save your progress">
        <h1>Save your progress</h1>
        <p>Signing in is not switched on in this version yet. Your record is saved on this phone.</p>
        <div className="spacer"><Link href="/profile" className="btn orange">Back</Link></div>
      </main>
    );
  }

  return (
    <main className="screen dark" style={{ paddingTop: 44 }} aria-label="Save your progress">
      <h1>Save your progress</h1>
      <p>{step === 'email' ? 'Keep stats and games across devices.' : `We emailed a code to ${cleanEmail(email)}.`}</p>
      {step === 'email' ? (
        <label className="card" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 14 }}>Email</span>
          <input className="name-input" type="email" inputMode="email" autoComplete="email" autoFocus value={email} placeholder="you@example.com"
            onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && isEmail(email) && !busy) void sendCode(); }} />
        </label>
      ) : (
        <label className="card" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 14 }}>Code</span>
          <input className="name-input" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={8} value={code} placeholder="123456"
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => { if (e.key === 'Enter' && code.length >= 6 && !busy) void confirm(); }} />
        </label>
      )}
      {problem && <div className="toast" role="alert">{problem}</div>}
      <div className="spacer" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {step === 'email'
          ? <button className="btn orange" disabled={busy || !isEmail(email)} onClick={() => void sendCode()}>{busy ? 'Sending…' : 'Continue'}</button>
          : <>
              <button className="btn orange" disabled={busy || code.length < 6} onClick={() => void confirm()}>{busy ? 'Checking…' : 'Sign in'}</button>
              <button className="btn ghost" disabled={busy} onClick={() => { setStep('email'); setCode(''); setProblem(null); }}>Use a different email</button>
            </>}
        <Link href="/" className="btn ghost">Play as guest</Link>
      </div>
    </main>
  );
}
