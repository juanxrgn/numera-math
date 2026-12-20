import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { MathMethodDefinition, MethodProgress, PillarInfo } from '../types/math';
import { MasteryRing } from './MasteryRing';

interface MethodCardProps {
  method: MathMethodDefinition;
  pillar: PillarInfo;
  progress?: MethodProgress;
  isSelected?: boolean;
  onOpen: (methodId: MathMethodDefinition['id']) => void;
  compact?: boolean;
}

export const MethodCard: React.FC<MethodCardProps> = ({
  method,
  pillar,
  progress,
  isSelected = false,
  onOpen,
  compact = false,
}) => {
  const mastery = progress?.mastery ?? 0;

  return (
    <button
      type="button"
      onClick={() => onOpen(method.id)}
      className={`group w-full text-left transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 ${
        isSelected ? 'liquid-glass-strong' : 'liquid-glass'
      } ${compact ? 'rounded-[20px] p-3.5' : 'rounded-[24px] p-5'} hover:-translate-y-0.5`}
      style={
        isSelected
          ? {
              borderColor: `color-mix(in srgb, ${pillar.color} 42%, var(--glass-border))`,
            }
          : undefined
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: pillar.color }}
            />
            <span
              className="text-[11px] font-medium truncate"
              style={{ color: 'var(--text-muted)' }}
            >
              {pillar.title}
            </span>
          </div>

          <h3
            className={`font-display font-semibold leading-snug ${compact ? 'text-[13px]' : 'text-[15px]'}`}
            style={{ color: 'var(--text-primary)' }}
          >
            {compact ? method.shortName : method.name}
          </h3>

          {!compact && (
            <p
              className="text-xs sm:text-[13px] mt-1.5 leading-relaxed line-clamp-2"
              style={{ color: 'var(--text-secondary)' }}
            >
              {method.tagline}
            </p>
          )}
        </div>

        <MasteryRing
          value={mastery}
          size={compact ? 38 : 48}
          strokeWidth={compact ? 3.5 : 4}
          color={pillar.color}
          className="shrink-0"
        />
      </div>

      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${
          compact ? 'mt-2.5' : 'mt-4 pt-3 border-t'
        }`}
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          <span className="inline-flex items-center gap-1.5" title={`Dificultad ${method.difficulty} de 5`}>
            <span>Dif.</span>
            <span className="inline-flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className="w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: n <= method.difficulty ? pillar.color : 'var(--border-strong)',
                  }}
                />
              ))}
            </span>
          </span>
          {!compact && (
            <span className="font-mono-num">Uso {method.everydayScore}/5</span>
          )}
        </div>

        {!compact && (
          <span
            className="inline-flex items-center gap-1 text-xs font-medium transition-transform group-hover:translate-x-0.5"
            style={{ color: pillar.color }}
          >
            Abrir
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
    </button>
  );
};
