'use client';

import { useEffect, useRef, useState } from 'react';

const PIPS: Record<number, number[]> = {
  1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
};

export function Die({ n }: { n: number }) {
  const on = PIPS[n] ?? [];
  return <div className="die">{Array.from({ length: 9 }, (_, i) => <i key={i} className={on.includes(i) ? 'on' : ''} />)}</div>;
}

/** Shows the two dice. When `rollKey` changes the faces tumble for half a second, then settle on `values`. */
export function Dice({ values, rollKey }: { values: [number, number]; rollKey: number }) {
  const [shown, setShown] = useState<[number, number]>(values);
  const [rolling, setRolling] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; setShown(values); return; }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setShown(values); return; }
    setRolling(true);
    const tick = setInterval(() => setShown([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]), 70);
    const stop = setTimeout(() => { clearInterval(tick); setShown(values); setRolling(false); }, 520);
    return () => { clearInterval(tick); clearTimeout(stop); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollKey]);

  return (
    <div className={`dice${rolling ? ' rolling' : ''}`} role="img" aria-label={`Dice: ${values[0]} and ${values[1]}`}>
      <Die n={shown[0]} /><Die n={shown[1]} />
    </div>
  );
}
