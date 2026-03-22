"use client";

export default function TypingIndicator({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1 px-4 py-3 ${className}`}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-2 h-2 rounded-full bg-[#8BACFF]"
          style={{
            animation: "bounceDot 1.2s ease infinite",
            animationDelay: `${i * 0.15}s`,
          }}
        />
      ))}
    </div>
  );
}
