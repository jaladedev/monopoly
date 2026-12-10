import QRCode from 'qrcode';

/** A QR code drawn as one SVG path (no images, nothing downloaded). */
export function QR({ text, size = 150, label }: { text: string; size?: number; label: string }) {
  const { size: n, data } = QRCode.create(text, { errorCorrectionLevel: 'M' }).modules;
  const quiet = 2;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (data[y * n + x]) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
  const full = n + quiet * 2;
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${full} ${full}`} shapeRendering="crispEdges" style={{ display: 'block', margin: '0 auto', borderRadius: 14, background: '#fff' }}>
      <path d={d} fill="#14201A" />
    </svg>
  );
}
