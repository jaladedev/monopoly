import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SettingsApplier } from '@/components/SettingsApplier';

export const metadata: Metadata = {
  title: 'Lagos Tycoon',
  description: 'Buy the city, one street at a time. A Lagos-themed board game for 2 to 6 players.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0F2A1F' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* Loaded in the browser, so the build never depends on the network. Fallback stacks are in globals.css. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet" />
      </head>
      <body><SettingsApplier /><div id="sr-live" className="sr-only" role="status" aria-live="polite" />{children}</body>
    </html>
  );
}
