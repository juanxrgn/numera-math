import React, { useId } from 'react';
import type { DiffSquaresData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  sanitizeSvgId,
  type VisualizerCommonProps,
} from './vizHelpers';

export const DiffSquaresViz: React.FC<VisualizerCommonProps<DiffSquaresData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId);

  const W = 720;
  const H = 335;

  const sqSize = 216;
  const ox = 86;
  const oy = 68;

  // Proporción visual legible de d frente al punto medio m
  const rawRatio = data.midpoint > 0 ? data.distance / data.midpoint : 0.25;
  const dPx = data.distance === 0 ? 0 : Math.max(38, Math.min(72, sqSize * Math.max(rawRatio, 0.2)));
  const keepPx = sqSize - dPx;

  const showCut = activeStep >= 1 || totalSteps <= 1;
  const showResult = activeStep >= Math.max(totalSteps - 1, 2) || totalSteps <= 2;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Diferencia de cuadrados para ${problemText ?? `${data.a} × ${data.b}`}: ${formatNum(data.midpoint)}² menos ${formatNum(data.distance)}² igual a ${formatNum(data.total)}`}
      >
        <defs>
          <pattern id={`cut-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="8" stroke={COLORS.rose} strokeWidth="2.4" strokeOpacity="0.6" />
          </pattern>
        </defs>

        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Identidad geométrica: (m − d)(m + d) = m² − d²
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13" fontWeight="700" className="font-mono-num">
          m = {formatNum(data.midpoint)}, d = {formatNum(data.distance)}
        </text>

        {/* Cuadrado grande m × m */}
        <g>
          {/* Rectángulo principal (m - d) × (m - d) */}
          <rect
            x={ox}
            y={oy}
            width={keepPx}
            height={keepPx}
            rx="4"
            fill={COLORS.cyanSoft}
            stroke={COLORS.cyan}
            strokeWidth="1.8"
          />
          <text
            x={ox + keepPx / 2}
            y={oy + keepPx / 2 + 5}
            textAnchor="middle"
            fill={COLORS.textPrimary}
            fontSize="13"
            fontWeight="700"
            className="font-mono-num"
          >
            (m−d)²
          </text>

          {/* Franja derecha d × (m - d) */}
          {dPx > 0 && (
            <g style={{ opacity: showCut ? 1 : 0.65, transition: 'opacity 320ms ease' }}>
              <rect
                x={ox + keepPx}
                y={oy}
                width={dPx}
                height={keepPx}
                rx="4"
                fill={COLORS.amberSoft}
                stroke={COLORS.amber}
                strokeWidth="1.6"
              />
              <text
                x={ox + keepPx + dPx / 2}
                y={oy + keepPx / 2 + 4}
                textAnchor="middle"
                fill={COLORS.amber}
                fontSize="11"
                fontWeight="700"
              >
                d·(m−d)
              </text>
            </g>
          )}

          {/* Franja inferior (m - d) × d */}
          {dPx > 0 && (
            <g style={{ opacity: showCut ? 1 : 0.65, transition: 'opacity 320ms ease' }}>
              <rect
                x={ox}
                y={oy + keepPx}
                width={keepPx}
                height={dPx}
                rx="4"
                fill={COLORS.amberSoft}
                stroke={COLORS.amber}
                strokeWidth="1.6"
              />
              <text
                x={ox + keepPx / 2}
                y={oy + keepPx + dPx / 2 + 4}
                textAnchor="middle"
                fill={COLORS.amber}
                fontSize="11"
                fontWeight="700"
              >
                (m−d)·d
              </text>
            </g>
          )}

          {/* Cuadradito d² restado en la esquina inferior derecha */}
          {dPx > 0 && (
            <g className={showCut ? 'anim-pop' : undefined}>
              <rect
                x={ox + keepPx}
                y={oy + keepPx}
                width={dPx}
                height={dPx}
                rx="4"
                fill={`url(#cut-${uid})`}
                stroke={COLORS.rose}
                strokeWidth="2.2"
                strokeDasharray="4 3"
              />
              <text
                x={ox + keepPx + dPx / 2}
                y={oy + keepPx + dPx / 2 + 4}
                textAnchor="middle"
                fill={COLORS.rose}
                fontSize="12"
                fontWeight="800"
                className="font-mono-num"
              >
                −d²
              </text>
            </g>
          )}

          {/* Dimensiones exteriores */}
          <text x={ox + keepPx / 2} y={oy - 10} textAnchor="middle" fill={COLORS.cyan} fontSize="11.5" fontWeight="700" className="font-mono-num">
            m − d = {formatNum(data.midpoint - data.distance)}
          </text>
          {dPx > 0 && (
            <text x={ox + keepPx + dPx / 2} y={oy - 10} textAnchor="middle" fill={COLORS.amber} fontSize="11.5" fontWeight="700" className="font-mono-num">
              d = {formatNum(data.distance)}
            </text>
          )}
          <text
            x={ox - 12}
            y={oy + sqSize / 2}
            textAnchor="end"
            fill={COLORS.textSecondary}
            fontSize="12"
            fontWeight="700"
            className="font-mono-num"
          >
            m = {formatNum(data.midpoint)}
          </text>
          <text
            x={ox + sqSize / 2}
            y={oy + sqSize + 20}
            textAnchor="middle"
            fill={COLORS.textSecondary}
            fontSize="11.5"
            fontWeight="600"
          >
            Área total del cuadrado grande = {formatNum(data.midpointSquare)}
          </text>
        </g>

        {/* Panel derecho con la ecuación paso a paso */}
        <g transform="translate(358, 66)">
          <rect
            x={0}
            y={0}
            width={326}
            height={data.parityAdjustment ? 228 : 196}
            rx="16"
            fill={COLORS.bgElevated}
            stroke={COLORS.borderSubtle}
          />
          <text x={20} y={28} fill={COLORS.textMuted} fontSize="11" fontWeight="700">
            CÁLCULO RÁPIDO
          </text>

          <g transform="translate(20, 44)">
            <rect width={286} height={36} rx="9" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.2" />
            <text x={12} y={23} fill={COLORS.textPrimary} fontSize="13.5" fontWeight="700" className="font-mono-num">
              m² = {formatNum(data.midpoint)}² = {formatNum(data.midpointSquare)}
            </text>
          </g>

          <g transform="translate(20, 90)" style={{ opacity: showCut ? 1 : 0.35, transition: 'opacity 300ms ease' }}>
            <rect width={286} height={36} rx="9" fill={COLORS.roseSoft} stroke={COLORS.rose} strokeWidth="1.2" />
            <text x={12} y={23} fill={COLORS.textPrimary} fontSize="13.5" fontWeight="700" className="font-mono-num">
              − d² = −{formatNum(data.distance)}² = −{formatNum(data.distanceSquare)}
            </text>
          </g>

          {data.parityAdjustment && (
            <g transform="translate(20, 136)">
              <rect width={286} height={32} rx="8" fill={COLORS.amberSoft} stroke={COLORS.amber} strokeWidth="1.2" />
              <text x={12} y={21} fill={COLORS.textPrimary} fontSize="11.5" fontWeight="600" className="font-mono-num">
                Ajuste impar: {data.parityAdjustment.label}
              </text>
            </g>
          )}

          <g
            transform={`translate(20, ${data.parityAdjustment ? 178 : 140})`}
            style={{ opacity: showResult ? 1 : 0.4, transition: 'opacity 300ms ease' }}
          >
            <rect width={286} height={40} rx="10" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.6" />
            <text x={143} y={26} textAnchor="middle" fill={COLORS.emerald} fontSize="15.5" fontWeight="800" className="font-mono-num">
              {formatNum(data.midpointSquare)} − {formatNum(data.distanceSquare)}
              {data.parityAdjustment ? ` + ${formatNum(data.parityAdjustment.addedTerm)}` : ''} = {formatNum(data.total)}
            </text>
          </g>
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Cuadrado base (m−d)²
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Franjas de grosor d
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-rose)] bg-[var(--accent-rose-soft)]" />
          Esquina restada (d²)
        </span>
      </div>
    </div>
  );
};
