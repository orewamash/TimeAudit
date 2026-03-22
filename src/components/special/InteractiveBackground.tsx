"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";

export default function InteractiveBackground() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const updateMousePosition = (e: MouseEvent) => {
      setMousePosition({
        x: e.clientX,
        y: e.clientY,
      });
    };

    window.addEventListener("mousemove", updateMousePosition);
    return () => window.removeEventListener("mousemove", updateMousePosition);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Base ambient glowing orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-[#8BACFF]/5 blur-[120px] dark:bg-[#8BACFF]/10 mix-blend-screen" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-[#A78BFA]/5 blur-[120px] dark:bg-[#A78BFA]/10 mix-blend-screen" />
      <div className="absolute top-[40%] left-[60%] w-[30%] h-[30%] rounded-full bg-[#6EE7B7]/5 blur-[100px] dark:bg-[#6EE7B7]/10 mix-blend-screen" />
      
      {/* Interactive cursor glow */}
      <motion.div
        className="absolute w-[800px] h-[800px] rounded-full blur-[150px] mix-blend-screen max-sm:hidden"
        style={{
          background: "radial-gradient(circle, rgba(139, 172, 255, 0.12) 0%, rgba(167, 139, 250, 0.05) 40%, transparent 70%)"
        }}
        animate={{
          x: mousePosition.x - 400,
          y: mousePosition.y - 400,
        }}
        transition={{ type: "tween", ease: "circOut", duration: 0.8 }}
      />
    </div>
  );
}
