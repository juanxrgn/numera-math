import React, { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FastForward,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { TraceStep } from '../types/math';

export type PlaybackSpeed = 0.75 | 1 | 1.5;

interface StepPlayerProps {
  steps: TraceStep[];
  activeStep: number;
  onStepChange: (stepIndex: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  speed: PlaybackSpeed;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  accentColor?: string;
}

const SPEEDS: PlaybackSpeed[] = [0.75, 1, 1.5];

export const StepPlayer: React.FC<StepPlayerProps> = ({
  steps,
  activeStep,
  onStepChange,
  isPlaying,
  onTogglePlay,
  speed,
  onSpeedChange,
  accentColor = 'var(--accent-cyan)',
}) => {
  const total = steps.length;
  const clampedStep = Math.min(Math.max(0, activeStep), Math.max(0, total - 1));
  const currentStep = steps[clampedStep];

  useEffect(() => {
    if (!isPlaying || total <= 1) return;
    const baseDelayMs = 2400;
    const intervalMs = Math.round(baseDelayMs / speed);

    const timer = window.setTimeout(() => {
      if (clampedStep < total - 1) {
        onStepChange(clampedStep + 1);
      } else {
        onTogglePlay();
      }
    }, intervalMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, clampedStep, total, speed, onStepChange, onTogglePlay]);

  if (!currentStep) return null;

  const isFirst = clampedStep === 0;
  const isLast = clampedStep === total - 1;

  return (
    <div className="liquid-glass rounded-[24px] overflow-hidden">
      {/* Segmented Optical Timeline */}
      <div
        className="px-5 sm:px-6 pt-5 pb-3.5 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Secuencia paso a paso
          </span>
          <span className="font-mono-num text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            {clampedStep + 1} <span style={{ color: 'var(--text-muted)' }}>de {total}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Pasos de la explicación">
          {steps.map((step, idx) => {
            const isActive = idx === clampedStep;
            const isDone = idx < clampedStep;
            return (
              <button
                key={step.index}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Paso ${idx + 1}: ${step.title}`}
                onClick={() => onStepChange(idx)}
                className="flex-1 py-2 flex items-center cursor-pointer focus:outline-none focus-visible:ring-2 rounded-full"
              >
                <span
                  className="block w-full h-1.5 rounded-full transition-all duration-200"
                  style={{
                    backgroundColor: isActive
                      ? accentColor
                      : isDone
                      ? `color-mix(in srgb, ${accentColor} 45%, transparent)`
                      : 'var(--border-strong)',
                    transform: isActive ? 'scaleY(1.35)' : 'scaleY(1)',
                  }}
                />
                <span className="sr-only">{step.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Editorial Narration */}
      <div className="p-5 sm:p-6 anim-slide" key={clampedStep}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5 mb-1.5">
              <span
                className="font-mono-num text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                style={{
                  backgroundColor: `color-mix(in srgb, ${accentColor} 12%, transparent)`,
                  color: accentColor,
                }}
              >
                Paso {clampedStep + 1}
              </span>
              <h4
                className="font-display text-base sm:text-lg font-semibold leading-snug"
                style={{ color: 'var(--text-primary)' }}
              >
                {currentStep.title}
              </h4>
            </div>
            <p className="text-sm leading-relaxed mt-1.5 max-w-2xl" style={{ color: 'var(--text-secondary)' }}>
              {currentStep.narration}
            </p>
          </div>

          {currentStep.runningValue !== undefined && (
            <div className="liquid-glass-inset rounded-[18px] px-4 py-2 text-right shrink-0">
              <span className="block text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                Acumulado
              </span>
              <span className="font-mono-num text-base font-semibold" style={{ color: accentColor }}>
                {currentStep.runningValue}
              </span>
            </div>
          )}
        </div>

        <div className="liquid-glass-inset mt-5 rounded-[18px] px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 min-w-0">
          <code
            className="font-mono-num text-sm sm:text-[15px] font-medium whitespace-normal break-words sm:whitespace-nowrap min-w-0 flex-1"
            style={{ color: 'var(--text-primary)' }}
          >
            {currentStep.expression}
          </code>
          {!isLast && (
            <button
              type="button"
              onClick={() => onStepChange(total - 1)}
              className="liquid-glass-pill inline-flex items-center gap-1 text-xs font-medium shrink-0 min-h-[40px] px-3.5 rounded-full cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <FastForward className="w-3.5 h-3.5" />
              Final
            </button>
          )}
        </div>
      </div>

      {/* Controls Bar */}
      <div
        className="px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 border-t"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onStepChange(0)}
            disabled={isFirst && !isPlaying}
            title="Reiniciar"
            aria-label="Reiniciar explicación"
            className="liquid-glass-pill w-10 h-10 min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ color: 'var(--text-secondary)' }}
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onStepChange(Math.max(0, clampedStep - 1))}
            disabled={isFirst}
            title="Paso anterior"
            aria-label="Paso anterior"
            className="liquid-glass-pill min-h-[40px] min-w-[40px] px-3 sm:px-3.5 rounded-full inline-flex items-center justify-center gap-1 text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ color: 'var(--text-primary)' }}
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Anterior</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!isPlaying && isLast) {
                onStepChange(0);
              }
              onTogglePlay();
            }}
            className="min-h-[40px] px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold text-white transition-transform active:scale-95 cursor-pointer"
            style={{
              backgroundColor: accentColor,
              boxShadow: '0 4px 14px rgba(15, 23, 42, 0.14)',
            }}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{isPlaying ? 'Pausar' : isLast ? 'Repetir' : 'Reproducir'}</span>
          </button>

          <button
            type="button"
            onClick={() => onStepChange(Math.min(total - 1, clampedStep + 1))}
            disabled={isLast}
            title="Siguiente paso"
            aria-label="Siguiente paso"
            className="liquid-glass-pill min-h-[40px] min-w-[40px] px-3 sm:px-3.5 rounded-full inline-flex items-center justify-center gap-1 text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ color: 'var(--text-primary)' }}
          >
            <span className="hidden sm:inline">Siguiente</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Speed Selector */}
        <div
          className="liquid-glass-inset inline-flex items-center rounded-full p-1 gap-0.5"
          role="group"
          aria-label="Velocidad de reproducción"
        >
          {SPEEDS.map((option) => {
            const selected = option === speed;
            return (
              <button
                key={option}
                type="button"
                onClick={() => onSpeedChange(option)}
                className="font-mono-num min-h-[36px] min-w-[40px] px-2.5 rounded-full text-[11px] font-medium transition-all cursor-pointer"
                style={{
                  backgroundColor: selected ? 'var(--bg-surface-strong)' : 'transparent',
                  color: selected ? 'var(--text-primary)' : 'var(--text-muted)',
                  boxShadow: selected ? 'var(--glass-shadow-pill)' : 'none',
                }}
              >
                {option}×
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
