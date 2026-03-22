"use client";

import React, { useState } from 'react';

interface FolderProps {
  color?: string;
  size?: number;
  items?: React.ReactNode[];
  className?: string;
}

const darkenColor = (hex: string, percent: number): string => {
  let color = hex.startsWith('#') ? hex.slice(1) : hex;
  if (color.length === 3) color = color.split('').map(c => c + c).join('');
  const num = parseInt(color, 16);
  let r = Math.max(0, Math.min(255, Math.floor(((num >> 16) & 0xff) * (1 - percent))));
  let g = Math.max(0, Math.min(255, Math.floor(((num >> 8) & 0xff) * (1 - percent))));
  let b = Math.max(0, Math.min(255, Math.floor((num & 0xff) * (1 - percent))));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
};

const Folder: React.FC<FolderProps> = ({ color = '#22d3ee', size = 1, items = [], className = '' }) => {
  const maxItems = 3;
  const papers = items.slice(0, maxItems);
  while (papers.length < maxItems) papers.push(null);
  const [open, setOpen] = useState(false);
  const folderBackColor = darkenColor(color, 0.08);

  const getOpenTransform = (index: number) => {
    if (index === 0) return 'translate(-120%, -70%) rotate(-15deg)';
    if (index === 1) return 'translate(10%, -70%) rotate(15deg)';
    return 'translate(-50%, -100%) rotate(5deg)';
  };

  return (
    <div style={{ transform: `scale(${size})` }} className={className}>
      <div
        className={`group relative transition-all duration-200 ease-in cursor-pointer ${!open ? 'hover:-translate-y-2' : ''}`}
        style={open ? { transform: 'translateY(-8px)' } : undefined}
        onClick={() => setOpen(prev => !prev)}
      >
        <div className="relative w-[100px] h-[80px] rounded-tl-0 rounded-tr-[10px] rounded-br-[10px] rounded-bl-[10px]" style={{ backgroundColor: folderBackColor }}>
          <span className="absolute z-0 bottom-[98%] left-0 w-[30px] h-[10px] rounded-tl-[5px] rounded-tr-[5px]" style={{ backgroundColor: folderBackColor }} />
          {papers.map((item, i) => {
            const sizes = ['w-[70%] h-[80%]', 'w-[80%] h-[70%]', 'w-[90%] h-[60%]'];
            const bgColors = [darkenColor('#ffffff', 0.1), darkenColor('#ffffff', 0.05), '#ffffff'];
            return (
              <div
                key={i}
                className={`absolute z-20 bottom-[10%] left-1/2 transition-all duration-300 ease-in-out ${
                  !open ? 'transform -translate-x-1/2 translate-y-[10%] group-hover:translate-y-0' : 'hover:scale-110'
                } ${sizes[i]}`}
                style={{
                  ...(!open ? {} : { transform: getOpenTransform(i) }),
                  backgroundColor: bgColors[i],
                  borderRadius: '10px',
                }}
              >
                {item}
              </div>
            );
          })}
          <div
            className={`absolute z-30 w-full h-full origin-bottom transition-all duration-300 ease-in-out ${!open ? 'group-hover:[transform:skew(15deg)_scaleY(0.6)]' : ''}`}
            style={{ backgroundColor: color, borderRadius: '5px 10px 10px 10px', ...(open && { transform: 'skew(15deg) scaleY(0.6)' }) }}
          />
          <div
            className={`absolute z-30 w-full h-full origin-bottom transition-all duration-300 ease-in-out ${!open ? 'group-hover:[transform:skew(-15deg)_scaleY(0.6)]' : ''}`}
            style={{ backgroundColor: color, borderRadius: '5px 10px 10px 10px', ...(open && { transform: 'skew(-15deg) scaleY(0.6)' }) }}
          />
        </div>
      </div>
    </div>
  );
};

export default Folder;
