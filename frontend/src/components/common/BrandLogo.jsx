import { Sun } from 'lucide-react';

export default function BrandLogo({ dark = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 18 : 22;
  const boxSize = size === 'sm' ? 32 : 38;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          width: boxSize,
          height: boxSize,
          borderRadius: 10,
          background: dark ? '#facc15' : '#166534',
          color: dark ? '#14532d' : '#facc15',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(22, 101, 52, 0.2)',
          flexShrink: 0,
        }}
      >
        <Sun size={iconSize} strokeWidth={2.4} />
      </div>
      <div style={{ lineHeight: 1.15 }}>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: size === 'sm' ? '1.05rem' : '1.2rem',
            color: dark ? '#ffffff' : 'var(--color-text)',
            letterSpacing: '-0.02em',
          }}
        >
          Sun<span style={{ color: dark ? '#facc15' : '#10b981' }}>Share</span>
        </div>
        <div
          style={{
            fontSize: '0.68rem',
            fontWeight: 600,
            color: dark ? '#bbf7d0' : 'var(--color-text-muted)',
            letterSpacing: '0.03em',
          }}
        >
          ENERGY EXCHANGE
        </div>
      </div>
    </div>
  );
}
