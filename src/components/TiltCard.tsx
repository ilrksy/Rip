import React, { useRef, useState } from 'react';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  enabled?: boolean;
  maxTilt?: number;
  onClick?: () => void;
}

export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  style,
  enabled = true,
  maxTilt = 6.5,
  onClick,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState(
    'perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0)'
  );
  const [spot, setSpot] = useState({ x: 50, y: 20, active: false });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled || matchMedia('(prefers-reduced-motion: reduce)').matches || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * (maxTilt * 2);
    const rotX = (0.5 - py) * (maxTilt * 2);
    setTransform(
      `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(0)`
    );
    setSpot({ x: px * 100, y: py * 100, active: true });
  };

  const handleLeave = () => {
    setTransform('perspective(1100px) rotateX(0deg) rotateY(0deg) translateZ(0)');
    setSpot((s) => ({ ...s, active: false }));
  };

  return (
    <div
      ref={ref}
      className={`tilt-card ${spot.active ? 'spot-active' : ''} ${className}`}
      style={
        {
          ...style,
          transform: enabled ? transform : undefined,
          '--mx': `${spot.x}%`,
          '--my': `${spot.y}%`,
        } as React.CSSProperties
      }
      onPointerDown={handleMove}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onPointerCancel={handleLeave}
      onPointerUp={(event) => {
        if (event.pointerType !== 'mouse') handleLeave();
      }}
      onClick={onClick}
    >
      <div className="tilt-spotlight" aria-hidden="true" />
      {children}
    </div>
  );
};
