import React from 'react';

interface MasteryRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
  sublabel?: string;
  showValue?: boolean;
  className?: string;
}

export const MasteryRing: React.FC<MasteryRingProps> = ({
  value,
  size = 96,
  strokeWidth = 7,
  color = 'var(--accent-cyan)',
  label,
  sublabel,
  showValue = true,
  className = '',
}) => {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const fontSize = Math.max(10, Math.round(size * 0.22));

  return (
    <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
      <div
        className="relative inline-flex items-center justify-center rounded-full"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              transition: 'stroke-dashoffset 0.75s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </svg>
        {showValue && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span
              className="font-mono-num font-semibold leading-none tracking-tight"
              style={{ fontSize: `${fontSize}px`, color: 'var(--text-primary)' }}
            >
              {clamped}%
            </span>
            {sublabel && (
              <span
                className="mt-1 text-[10px] font-medium leading-none"
                style={{ color: 'var(--text-muted)' }}
              >
                {sublabel}
              </span>
            )}
          </div>
        )}
      </div>
      {label && (
        <span className="text-xs font-medium text-center" style={{ color: 'var(--text-secondary)' }}>
          {label}
        </span>
      )}
    </div>
  );
};
