import React, { useId } from 'react';
import type { RatioScaleData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  sanitizeSvgId,
  type VisualizerCommonProps,
} from './vizHelpers';

export const RatioScaleViz: React.FC<VisualizerCommonProps<RatioScaleData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId);

  const W = 720;
  const H = 310;
  const showScaled = activeStep >= 1 || totalSteps <= 1;
  const showResult = activeStep >= Math.max(totalSteps - 1, 2) || totalSteps <= 2;

  const isPowerOf10Div =
    data.scaledDivisor > 0 && Math.abs(Math.log10(data.scaledDivisor) - Math.round(Math.log10(data.scaledDivisor))) < 1e-6;
  const decimalPlaces = isPowerOf10Div ? Math.round(Math.log10(data.scaledDivisor)) : 0;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Escalado de razón para ${problemText ?? `${data.originalDividend} ÷ ${data.originalDivisor}`}: multiplicando por ${formatNum(data.factor)} queda ${formatNum(data.scaledDividend)} ÷ ${formatNum(data.scaledDivisor)} = ${data.exactQuotientText}`}
      >
        <defs>
          <marker id={`scale-arr-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.amber} />
          </marker>
        </defs>

        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Escalar la razón: misma proporción, divisor amigable
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.amber} fontSize="12" fontWeight="700">
          {data.shortcutLabel}
        </text>

        {/* Caja izquierda: fracción original */}
        <g transform="translate(42, 66)">
          <rect width={236} height={158} rx="16" fill={COLORS.bgElevated} stroke={COLORS.borderStrong} strokeWidth="1.4" />
          <text x={118} y={26} textAnchor="middle" fill={COLORS.textMuted} fontSize="11" fontWeight="700">
            DIVISIÓN ORIGINAL
          </text>

          {/* Barra dividendo */}
          <rect x={24} y={44} width={188} height={38} rx="9" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.8" />
          <text x={118} y={69} textAnchor="middle" fill={COLORS.textPrimary} fontSize="20" fontWeight="800" className="font-mono-num">
            {formatNum(data.originalDividend)}
          </text>

          {/* Línea de fracción */}
          <line x1={38} y1={95} x2={198} y2={95} stroke={COLORS.textSecondary} strokeWidth="2.4" strokeLinecap="round" />

          {/* Barra divisor */}
          <rect x={44} y={108} width={148} height={34} rx="9" fill={COLORS.violetSoft} stroke={COLORS.violet} strokeWidth="1.8" />
          <text x={118} y={131} textAnchor="middle" fill={COLORS.textPrimary} fontSize="18" fontWeight="800" className="font-mono-num">
            {formatNum(data.originalDivisor)}
          </text>
        </g>

        {/* Flechas de escalado simultáneo */}
        <g style={{ opacity: showScaled ? 1 : 0.25, transition: 'opacity 320ms ease' }}>
          <line
            x1={288}
            y1={129}
            x2={428}
            y2={129}
            stroke={COLORS.amber}
            strokeWidth="2.4"
            markerEnd={`url(#scale-arr-${uid})`}
            className={showScaled ? 'anim-draw' : undefined}
          />
          <line
            x1={288}
            y1={191}
            x2={428}
            y2={191}
            stroke={COLORS.amber}
            strokeWidth="2.4"
            markerEnd={`url(#scale-arr-${uid})`}
            className={showScaled ? 'anim-draw' : undefined}
          />

          {/* Insignia del factor */}
          <rect x={316} y={109} width={84} height={24} rx="12" fill={COLORS.bgSurface} stroke={COLORS.amber} strokeWidth="1.6" />
          <text x={358} y={125} textAnchor="middle" fill={COLORS.amber} fontSize="12" fontWeight="800" className="font-mono-num">
            × {formatNum(data.factor)}
          </text>
          <rect x={316} y={187} width={84} height={24} rx="12" fill={COLORS.bgSurface} stroke={COLORS.amber} strokeWidth="1.6" />
          <text x={358} y={203} textAnchor="middle" fill={COLORS.amber} fontSize="12" fontWeight="800" className="font-mono-num">
            × {formatNum(data.factor)}
          </text>
          <text x={358} y={163} textAnchor="middle" fill={COLORS.textMuted} fontSize="10.5" fontWeight="700">
            MISMA RAZÓN
          </text>
        </g>

        {/* Caja derecha: fracción escalada */}
        <g transform="translate(442, 66)" style={{ opacity: showScaled ? 1 : 0.25, transition: 'opacity 360ms ease' }}>
          <rect width={236} height={158} rx="16" fill={COLORS.bgElevated} stroke={COLORS.emerald} strokeWidth="1.8" />
          <text x={118} y={26} textAnchor="middle" fill={COLORS.emerald} fontSize="11" fontWeight="700">
            DIVISIÓN EQUIVALENTE
          </text>

          <rect x={20} y={44} width={196} height={38} rx="9" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.8" />
          <text x={118} y={69} textAnchor="middle" fill={COLORS.textPrimary} fontSize="20" fontWeight="800" className="font-mono-num">
            {formatNum(data.scaledDividend)}
          </text>

          <line x1={38} y1={95} x2={198} y2={95} stroke={COLORS.emerald} strokeWidth="2.6" strokeLinecap="round" />

          <rect x={44} y={108} width={148} height={34} rx="9" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.8" />
          <text x={118} y={131} textAnchor="middle" fill={COLORS.emerald} fontSize="19" fontWeight="800" className="font-mono-num">
            {formatNum(data.scaledDivisor)}
          </text>
        </g>

        {/* Cinta inferior de movimiento de coma / resultado */}
        <g transform="translate(42, 246)" style={{ opacity: showResult ? 1 : 0.35, transition: 'opacity 300ms ease' }}>
          <rect width={W - 84} height={46} rx="12" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.6" />
          <text x={20} y={28} fill={COLORS.textSecondary} fontSize="12" fontWeight="600">
            {decimalPlaces > 0
              ? `Mueve la coma ${decimalPlaces} ${decimalPlaces === 1 ? 'lugar' : 'lugares'} a la izquierda:`
              : `Divide fácilmente por ${formatNum(data.scaledDivisor)}:`}
          </text>
          <text
            x={W - 104}
            y={29}
            textAnchor="end"
            fill={COLORS.emerald}
            fontSize="16"
            fontWeight="800"
            className="font-mono-num"
          >
            {data.exactQuotientText}
          </text>
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Dividendo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-violet)] bg-[var(--accent-violet-soft)]" />
          Divisor original
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Factor común (×{formatNum(data.factor)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Divisor amigable
        </span>
      </div>
    </div>
  );
};
