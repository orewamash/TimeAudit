"use client";
import { ReactNode, useRef, useState, useCallback } from "react";

interface ReflectiveCardProps {
  children: ReactNode;
  className?: string;
  glareColor?: string;
  glareOpacity?: number;
  tiltAmount?: number;
}

export default function ReflectiveCard({
  children,
  className = "",
  glareColor = "139,172,255",
  glareOpacity = 0.12,
  tiltAmount = 6,
}: ReflectiveCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});
  const [glare, setGlare] = useState<React.CSSProperties>({ opacity: 0 });

  const handleMove = useCallback(
    (e: React.MouseEvent) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const rotateX = (y - 0.5) * -tiltAmount;
      const rotateY = (x - 0.5) * tiltAmount;
      setStyle({
        transform: `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02,1.02,1.02)`,
        transition: "transform 0.1s ease",
      });
      setGlare({
        opacity: 1,
        background: `radial-gradient(circle at ${x * 100}% ${y * 100}%, rgba(${glareColor},${glareOpacity}) 0%, transparent 60%)`,
      });
    },
    [tiltAmount, glareColor, glareOpacity]
  );

  const handleLeave = useCallback(() => {
    setStyle({ transform: "perspective(800px) rotateX(0) rotateY(0) scale3d(1,1,1)", transition: "transform 0.4s ease" });
    setGlare({ opacity: 0 });
  }, []);

  return (
    <div
      ref={ref}
      className={`relative overflow-hidden ${className}`}
      style={style}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {children}
      <div
        className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-300"
        style={glare}
      />
    </div>
  );
}
