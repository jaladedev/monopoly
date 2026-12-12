'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { JoinScreen } from './screens/Online';

/** The join screen, with the code from a scanned QR code (`/join?code=ABC234`) filled in. Read in the browser so the page can be exported as a plain file. */
function Inner() {
  return <JoinScreen initialCode={useSearchParams().get('code') ?? ''} />;
}

export default function JoinPage() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
