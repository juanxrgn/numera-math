import React from 'react';
import type { PercentageGridData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  getStateOpacity,
  getStepAccent,
  getStepState,
  type VisualizerCommonProps,
} from './vizHelpers';

export const PercentageGridViz: React.FC<VisualizerCommonProps<PercentageGridData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const hasFlip = data.usedFlip;
  const extraPctPreview = Math.max(0, data.displayPercent - 100);
  const H = (hasFlip ? 352 : 318) + (extraPctPreview > 0 ? 18 : 0);

  const gridSize = 220;
  const cellStep = gridSize / 10;
  const cellPad = 1.6;
  const gx = 52;
  const gy = hasFlip ? 88 : 58;

  const clampedPct = Math.max(0, Math.min(100, data.displayPercent));
  const extraPct = Math.max(0, data.displayPercent - 100);
  const fullCells = Math.floor(clampedPct);
  const fracCell = clampedPct - fullCells;

  // Mapear cada celda 0..99 al bloque (chunk) correspondiente según porcentajes acumulados
  const chunkRanges: Array<{ start: number; end: number; chunkIndex: number; stepIndex: number }> = [];
  let accPct = 0;
  data.chunks.forEach((chunk, idx) => {
    const start = accPct;
    const end = accPct + Math.max(chunk.percent, 0);
    chunkRanges.push({ start, end, chunkIndex: idx, stepIndex: chunk.stepIndex });
    accPct = end;
  });

  const getCellMeta = (cellIdx: number) => {
    const center = cellIdx + 0.5;
    for (const r of chunkRanges) {
      if (center >= r.start && center < r.end) return r;
    }
    return chunkRanges[chunkRanges.length - 1] ?? { start: 0, end: 100, chunkIndex: 0, stepIndex: 0 };
  };

  const effTotal = Math.max(totalSteps, data.chunks.length);
  const revealedSum = data.chunks.reduce(
    (sum, c) => (c.stepIndex <= activeStep || activeStep >= totalSteps - 1 ? sum + c.value : sum),
    0
  );

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Cuadrícula porcentual 10×10 para ${problemText ?? `${data.percent}% de ${data.base}`}, resultado ${formatNum(data.result)}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Cuadrícula porcentual (10 × 10 = 100%)
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13" fontWeight="700" className="font-mono-num">
          {formatNum(data.percent)}% de {formatNum(data.base)} = {formatNum(data.result)}
        </text>

        {/* Banner de simetría si se usó el flip */}
        {hasFlip && (
          <g className="anim-slide">
            <rect x={36} y={42} width={W - 72} height={32} rx="10" fill={COLORS.violetSoft} stroke={COLORS.violet} strokeWidth="1.4" />
            <text x={W / 2} y={62} textAnchor="middle" fill={COLORS.textPrimary} fontSize="12.5" fontWeight="700" className="font-mono-num">
              Simetría activada:  {formatNum(data.percent)}% de {formatNum(data.base)}  ⇄  {formatNum(data.displayPercent)}% de {formatNum(data.displayBase)}
            </text>
          </g>
        )}

        {/* Cuadrícula 10×10 */}
        <g transform={`translate(${gx}, ${gy})`}>
          <rect
            x={-6}
            y={-6}
            width={gridSize + 12}
            height={gridSize + 12}
            rx="12"
            fill={COLORS.bgElevated}
            stroke={COLORS.borderStrong}
            strokeWidth="1.4"
          />

          {Array.from({ length: 100 }, (_, i) => {
            const row = Math.floor(i / 10);
            const col = i % 10;
            const x = col * cellStep + cellPad;
            const y = row * cellStep + cellPad;
            const size = cellStep - cellPad * 2;

            const isFull = i < fullCells;
            const isPartial = i === fullCells && fracCell > 0.01;
            const meta = getCellMeta(i);
            const accent = getStepAccent(meta.chunkIndex);
            const state = getStepState(meta.stepIndex, activeStep, effTotal);

            if (!isFull && !isPartial) {
              return (
                <rect
                  key={i}
                  x={x}
                  y={y}
                  width={size}
                  height={size}
                  rx="4"
                  fill={COLORS.bgSurface}
                  stroke={COLORS.borderSubtle}
                  strokeWidth="0.8"
                />
              );
            }

            const opacity = getStateOpacity(state, 0.25);

            return (
              <g key={i} style={{ opacity, transition: 'opacity 260ms ease' }}>
                <rect
                  x={x}
                  y={y}
                  width={size}
                  height={size}
                  rx="4"
                  fill={isPartial ? COLORS.bgSurface : accent.solid}
                  stroke={accent.solid}
                  strokeWidth={state === 'active' ? 1.5 : 0.8}
                />
                {isPartial && (
                  <rect
                    x={x}
                    y={y}
                    width={size * fracCell}
                    height={size}
                    rx="3"
                    fill={accent.solid}
                  />
                )}
              </g>
            );
          })}

          {/* Badge si > 100% */}
          {extraPct > 0 && (
            <g transform={`translate(${gridSize / 2 - 58}, ${gridSize + 10})`}>
              <rect width={116} height={22} rx="11" fill={COLORS.amber} />
              <text x={58} y={15} textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800" className="font-mono-num">
                +{formatNum(extraPct)}% adicional
              </text>
            </g>
          )}
        </g>

        {/* Panel derecho: bloques porcentuales */}
        <g transform={`translate(320, ${gy - 6})`}>
          <rect
            x={0}
            y={0}
            width={364}
            height={232}
            rx="16"
            fill={COLORS.bgElevated}
            stroke={COLORS.borderSubtle}
          />
          <text x={20} y={26} fill={COLORS.textMuted} fontSize="11" fontWeight="700">
            DESCOMPOSICIÓN DE {formatNum(data.displayPercent)}% DE {formatNum(data.displayBase)}
          </text>

          {data.chunks.slice(0, 4).map((chunk, idx) => {
            const state = getStepState(chunk.stepIndex, activeStep, effTotal);
            const accent = getStepAccent(idx);
            const y = 42 + idx * 36;
            return (
              <g key={`pc-${idx}`} style={{ opacity: getStateOpacity(state, 0.3), transition: 'opacity 280ms ease' }}>
                <rect
                  x={16}
                  y={y}
                  width={332}
                  height={30}
                  rx="8"
                  fill={state === 'active' ? accent.soft : COLORS.bgSurface}
                  stroke={state === 'active' ? accent.solid : COLORS.borderSubtle}
                  strokeWidth={state === 'active' ? 1.8 : 1}
                />
                <circle cx={30} cy={y + 15} r="5" fill={accent.solid} />
                <text x={44} y={y + 19} fill={COLORS.textPrimary} fontSize="12" fontWeight="700">
                  {chunk.label}
                </text>
                <text x={334} y={y + 19} textAnchor="end" fill={accent.solid} fontSize="12.5" fontWeight="800" className="font-mono-num">
                  {formatNum(chunk.value)}
                </text>
              </g>
            );
          })}

          {data.chunks.length > 4 && (
            <text x={20} y={180} fill={COLORS.textMuted} fontSize="10.5">
              +{data.chunks.length - 4} bloques adicionales
            </text>
          )}

          {/* Total acumulado */}
          <rect x={16} y={184} width={332} height={36} rx="10" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.5" />
          <text x={30} y={207} fill={COLORS.textPrimary} fontSize="12.5" fontWeight="700">
            Total acumulado
          </text>
          <text x={334} y={207} textAnchor="end" fill={COLORS.emerald} fontSize="15" fontWeight="800" className="font-mono-num">
            {formatNum(revealedSum)}
          </text>
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--accent-cyan)]" />
          Bloque porcentual (1 celda = 1%)
        </span>
        {hasFlip && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-violet)] bg-[var(--accent-violet-soft)]" />
            Simetría x% de y = y% de x
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Resultado ({formatNum(data.result)})
        </span>
      </div>
    </div>
  );
};
