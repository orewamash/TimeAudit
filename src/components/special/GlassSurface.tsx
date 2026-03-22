"use client";
import { ReactNode } from "react";

interface GlassSurfaceProps {
  children: ReactNode;
  className?: string;
  blur?: number;
  opacity?: number;
  borderColor?: string;
}

export default function GlassSurface({
  children,
  className = "",
  blur = 16,
  opacity = 0.5,
  borderColor = "rgba(30,35,51,0.6)",
}: GlassSurfaceProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${className}`}
      style={{
        background: `rgba(12,15,26,${opacity})`,
        backdropFilter: `blur(${blur}px)`,
        WebkitBackdropFilter: `blur(${blur}px)`,
        border: `1px solid ${borderColor}`,
      }}
    >
      {/* subtle inner shine */}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl"
        style={{
          background: "linear-gradient(135deg, rgba(139,172,255,0.03) 0%, transparent 50%)",
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
