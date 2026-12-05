import React, { useMemo } from 'react';
import { generateAvatarConfigFromSeed, generatePixelGrid, PixelAvatarConfig } from '@/utils/avatarGenerator';

interface PixelAvatarProps {
  seed: string;
  size?: number;
  className?: string;
  customConfig?: Partial<PixelAvatarConfig>;
}

export const PixelAvatar: React.FC<PixelAvatarProps> = ({
  seed,
  size = 48,
  className = '',
  customConfig
}) => {
  const config = useMemo(() => {
    const base = generateAvatarConfigFromSeed(seed);
    return { ...base, ...customConfig };
  }, [seed, customConfig]);

  const grid = useMemo(() => generatePixelGrid(config), [config]);

  return (
    <div
      className={`relative inline-block rounded-xl overflow-hidden border border-white/10 shadow-sm transition-all hover:scale-105 ${className}`}
      style={{
        width: size,
        height: size,
        minWidth: size,
        minHeight: size,
      }}
    >
      <svg
        viewBox="0 0 8 8"
        width="100%"
        height="100%"
        className="shape-rendering-crispEdges block"
        style={{ imageRendering: 'pixelated' }}
      >
        {grid.map((row, y) =>
          row.map((color, x) => (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={color}
            />
          ))
        )}
      </svg>
    </div>
  );
};
