/**
 * Where this page was served from, as far as local play is concerned:
 * - lan: a private address (192.168.x.x, 10.x.x.x, 172.16 to 31, 169.254, *.local). Other phones on the same Wi-Fi or hotspot can reach it.
 * - loopback: localhost. Only this device can reach it, so a QR code of the address is useless to friends.
 * - internet: a normal website.
 */
export type HostKind = 'lan' | 'loopback' | 'internet';

export function hostKind(hostname: string): HostKind {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h === '::1' || /^127\./.test(h)) return 'loopback';
  if (h.endsWith('.local')) return 'lan';
  if (/^(10\.|192\.168\.|169\.254\.)/.test(h)) return 'lan';
  const m = /^172\.(\d+)\./.exec(h);
  if (m && Number(m[1]) >= 16 && Number(m[1]) <= 31) return 'lan';
  if (/^f[cd][0-9a-f]{2}:/.test(h) || /^fe80:/.test(h)) return 'lan';
  return 'internet';
}
