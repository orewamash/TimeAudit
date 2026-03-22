"use client";
import { ReactNode, useRef, useEffect, useCallback, useState } from "react";

interface PixelCardProps {
  children: ReactNode;
  className?: string;
  gap?: number;
  speed?: number;
  colors?: string[];
}

export default function PixelCard({
  children,
  className = "",
  gap = 6,
  speed = 30,
  colors = ["#8BACFF", "#6EE7B7", "#A78BFA"],
}: PixelCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);
  const pixelsRef = useRef<Array<{ x: number; y: number; color: string; size: number; maxSize: number; growing: boolean; speed: number }>>([]);
  const [hovered, setHovered] = useState(false);

  const initPixels = useCallback(() => {
    if (!containerRef.current || !canvasRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    const canvas = canvasRef.current;
    canvas.width = w;
    canvas.height = h;
    const pxs: typeof pixelsRef.current = [];
    for (let x = 0; x < w; x += gap) {
      for (let y = 0; y < h; y += gap) {
        pxs.push({
          x, y,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: 0,
          maxSize: Math.random() * 2.5 + 0.5,
          growing: true,
          speed: (Math.random() * 0.5 + 0.2) * (speed / 100),
        });
      }
    }
    pixelsRef.current = pxs;
  }, [gap, speed, colors]);

  useEffect(() => {
    initPixels();
    const obs = new ResizeObserver(() => initPixels());
    if (containerRef.current) obs.observe(containerRef.current);
    return () => { obs.disconnect(); if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [initPixels]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const pxs = pixelsRef.current;
      for (let i = 0; i < pxs.length; i++) {
        const p = pxs[i];
        if (hovered) {
          if (p.growing) { p.size += p.speed; if (p.size >= p.maxSize) p.growing = false; }
          else { p.size -= p.speed * 0.5; if (p.size <= p.maxSize * 0.3) p.growing = true; }
        } else {
          p.size -= p.speed * 1.5;
          if (p.size < 0) p.size = 0;
        }
        if (p.size > 0) {
          ctx.fillStyle = p.color;
          const offset = (3 - p.size) / 2;
          ctx.fillRect(p.x + offset, p.y + offset, p.size, p.size);
        }
      }
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [hovered]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-2xl border border-[#1E2333] ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-0" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
