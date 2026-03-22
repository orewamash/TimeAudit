"use client";

import { useRef, useCallback, useState, type ReactNode } from 'react';

interface BorderGlowProps {
  children?: ReactNode;
  className?: string;
  glowColor?: string;
  borderRadius?: number;
  colors?: string[];
}

function buildMeshGradients(colors: string[]): string[] {
  const positions = ['80% 55%', '69% 34%', '8% 6%', '41% 38%', '86% 85%', '82% 18%', '51% 4%'];
  const colorMap = [0, 1, 2, 0, 1, 2, 1];
  const gradients: string[] = [];
  for (let i = 0; i < 7; i++) {
    const c = colors[Math.min(colorMap[i], colors.length - 1)];
    gradients.push(`radial-gradient(at ${positions[i]}, ${c} 0px, transparent 50%)`);
  }
  gradients.push(`linear-gradient(${colors[0]} 0 100%)`);
  return gradients;
}

const BorderGlow: React.FC<BorderGlowProps> = ({
  children,
  className = '',
  glowColor = '34 211 238',
  borderRadius = 16,
  colors = ['#22d3ee', '#38bdf8', '#6366f1'],
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [cursorAngle, setCursorAngle] = useState(45);
  const [edgeProximity, setEdgeProximity] = useState(0);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const dx = x - cx, dy = y - cy;

    // Edge proximity
    let kx = Infinity, ky = Infinity;
    if (dx !== 0) kx = cx / Math.abs(dx);
    if (dy !== 0) ky = cy / Math.abs(dy);
    setEdgeProximity(Math.min(Math.max(1 / Math.min(kx, ky), 0), 1));

    // Angle
    const rad = Math.atan2(dy, dx);
    let deg = rad * (180 / Math.PI) + 90;
    if (deg < 0) deg += 360;
    setCursorAngle(deg);
  }, []);

  const borderOpacity = isHovered ? Math.max(0, (edgeProximity * 100 - 50) / 50) : 0;
  const meshGradients = buildMeshGradients(colors);
  const borderBg = meshGradients.map(g => `${g} border-box`);
  const angleDeg = `${cursorAngle.toFixed(1)}deg`;

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => { setIsHovered(false); setEdgeProximity(0); }}
      className={`relative grid isolate border border-white/10 ${className}`}
      style={{
        background: 'var(--card)',
        borderRadius: `${borderRadius}px`,
        boxShadow: '0 4px 30px rgba(0,0,0,0.2)',
      }}
    >
      <div
        className="absolute inset-0 rounded-[inherit] -z-[1] transition-opacity duration-300"
        style={{
          border: '1px solid transparent',
          background: [
            `linear-gradient(var(--card) 0 100%) padding-box`,
            ...borderBg,
          ].join(', '),
          opacity: borderOpacity,
          maskImage: `conic-gradient(from ${angleDeg} at center, black 25%, transparent 40%, transparent 60%, black 75%)`,
          WebkitMaskImage: `conic-gradient(from ${angleDeg} at center, black 25%, transparent 40%, transparent 60%, black 75%)`,
        }}
      />
      <div className="flex flex-col relative overflow-hidden z-[1] rounded-[inherit]">
        {children}
      </div>
    </div>
  );
};

export default BorderGlow;
