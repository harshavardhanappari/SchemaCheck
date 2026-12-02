// One stroke weight (1.5) and one size, drawn for this product.
const base = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export const CheckIcon = () => (
  <svg {...base}><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>
);
export const ListIcon = () => (
  <svg {...base}><path d="M5.5 4.5h8M5.5 8h8M5.5 11.5h8M2.5 4.5h.01M2.5 8h.01M2.5 11.5h.01" /></svg>
);
export const ChevronIcon = () => (
  <svg {...base}><path d="M5 6.5l3 3 3-3" /></svg>
);

export const Mark = () => (
  <svg className="mark" width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="var(--accent)" />
    <path d="M9 16.5l4.5 4.5L23 11" fill="none" stroke="var(--on-accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Verdict glyphs are drawn, not filled: the ring and the mark both use pathLength=1 so CSS can draw them in.
const glyphPaths = {
  good: 'M10.5 18.5l5 5 10-11',
  warn: 'M18 10.5v9M18 25.2v.01',
  bad: 'M12.5 12.5l11 11M23.5 12.5l-11 11'
};
export const VerdictGlyph = ({ tone, pulse }) => (
  <svg className={`glyph glyph-${tone}`} width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    {pulse && <circle className="glyph-pulse" cx="18" cy="18" r="16" strokeWidth="1.5" />}
    <circle className="glyph-ring" cx="18" cy="18" r="16" pathLength="1" />
    <path className="glyph-mark" d={glyphPaths[tone]} pathLength="1" />
  </svg>
);

export const SunIcon = () => (
  <svg {...base}><circle cx="8" cy="8" r="2.8" /><path d="M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1" /></svg>
);
export const MoonIcon = () => (
  <svg {...base}><path d="M13.2 9.6A5.4 5.4 0 016.4 2.8a5.4 5.4 0 106.8 6.8z" /></svg>
);
export const AutoIcon = () => (
  <svg {...base}><circle cx="8" cy="8" r="5.6" /><path d="M8 2.4v11.2" /><path d="M8 2.4a5.6 5.6 0 010 11.2z" fill="currentColor" stroke="none" /></svg>
);
