import React from 'react';
import type { AreaModelData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  getStateOpacity,
  getStepAccent,
  getStepState,
  type VisualizerCommonProps,
} from './vizHelpers';

/**
 * Calcula anchos/altos proporcionales con peso mínimo para que ningún bloque quede aplastado
 * ni con números grandes (ej. 1000 vs 2).
 */
function computeProportionalSizes(values: number[], totalSpan: number, minSize: number): number[] {
  if (values.length === 0) return [];
  if (values.length === 1) return [totalSpan];
  const weights = values.map((v) => Math.max(Math.pow(Math.max(Math.abs(v), 1), 0.36), 0.8));
  const sumW = weights.reduce((acc, w) => acc + w, 0);
  const raw = weights.map((w) => (w / sumW) * totalSpan);

  // Garantiza mínimo legible redistribuyendo el sobrante
  const clamped = raw.map((s) => Math.max(s, minSize));
  const sumClamped = clamped.reduce((a, b) => a + b, 0);
  if (sumClamped === totalSpan) return clamped;
  const excess = sumClamped - totalSpan;
  const flexibleSum = clamped.reduce((acc, s) => acc + Math.max(0, s - minSize), 0);
  if (flexibleSum <= 0) return values.map(() => totalSpan / values.length);
  return clamped.map((s) => {
    const flex = Math.max(0, s - minSize);
    return s - (flex / flexibleSum) * excess;
  });
}

export const AreaModelViz: React.FC<VisualizerCommonProps<AreaModelData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 345;
  const gridLeft = 104;
  const gridTop = 76;
  const gridW = 556;
  const gridH = 188;

  const colSizes = computeProportionalSizes(data.cols, gridW, Math.min(82, gridW / Math.max(data.cols.length, 1)));
  const rowSizes = computeProportionalSizes(data.rows, gridH, Math.min(54, gridH / Math.max(data.rows.length, 1)));

  const colOffsets: number[] = [];
  colSizes.reduce((acc, s, i) => {
    colOffsets[i] = acc;
    return acc + s;
  }, gridLeft);

  const rowOffsets: number[] = [];
  rowSizes.reduce((acc, s, i) => {
    rowOffsets[i] = acc;
    return acc + s;
  }, gridTop);

  const revealedProducts = data.cells.filter((c) => c.stepIndex <= activeStep || activeStep >= totalSteps - 1);
  const partialSum = revealedProducts.reduce((acc, c) => acc + c.product, 0);
  const effTotal = Math.max(totalSteps, data.cells.length);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Modelo de área para ${problemText ?? `${data.a} × ${data.b}`}, suma de áreas parciales igual a ${formatNum(data.total)}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Modelo de área geométrico
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.textMuted} fontSize="12" className="font-mono-num">
          {formatNum(data.a)} × {formatNum(data.b)} = {formatNum(data.total)}
        </text>

        {/* Etiquetas de columnas (arriba) */}
        {data.cols.map((val, cIdx) => {
          const x = colOffsets[cIdx];
          const w = colSizes[cIdx];
          return (
            <g key={`col-${cIdx}`}>
              <rect
                x={x + 2}
                y={46}
                width={Math.max(24, w - 4)}
                height={22}
                rx="6"
                fill={COLORS.amberSoft}
              />
              <text
                x={x + w / 2}
                y={61}
                textAnchor="middle"
                fill={COLORS.amber}
                fontSize="12.5"
                fontWeight="700"
                className="font-mono-num"
              >
                {formatNum(val)}
              </text>
            </g>
          );
        })}

        {/* Etiquetas de filas (izquierda) */}
        {data.rows.map((val, rIdx) => {
          const y = rowOffsets[rIdx];
          const h = rowSizes[rIdx];
          return (
            <g key={`row-${rIdx}`}>
              <rect
                x={36}
                y={y + h / 2 - 13}
                width={58}
                height={26}
                rx="7"
                fill={COLORS.cyanSoft}
              />
              <text
                x={65}
                y={y + h / 2 + 5}
                textAnchor="middle"
                fill={COLORS.cyan}
                fontSize="12.5"
                fontWeight="700"
                className="font-mono-num"
              >
                {formatNum(val)}
              </text>
            </g>
          );
        })}

        {/* Marco exterior del rectángulo */}
        <rect
          x={gridLeft - 2}
          y={gridTop - 2}
          width={gridW + 4}
          height={gridH + 4}
          rx="12"
          fill="none"
          stroke={COLORS.borderStrong}
          strokeWidth="1.5"
        />

        {/* Celdas del producto parcial */}
        {data.cells.map((cell) => {
          const x = colOffsets[cell.colIndex] ?? gridLeft;
          const y = rowOffsets[cell.rowIndex] ?? gridTop;
          const w = colSizes[cell.colIndex] ?? 60;
          const h = rowSizes[cell.rowIndex] ?? 50;
          const state = getStepState(cell.stepIndex, activeStep, effTotal);
          const accent = getStepAccent(cell.stepIndex);
          const opacity = getStateOpacity(state, 0.28);
          const isActive = state === 'active';
          const showFormula = h >= 44 && w >= 72;

          return (
            <g
              key={`${cell.rowIndex}-${cell.colIndex}`}
              style={{ opacity, transition: 'opacity 300ms ease' }}
              className={isActive ? 'anim-pop' : undefined}
            >
              <rect
                x={x + 2}
                y={y + 2}
                width={Math.max(8, w - 4)}
                height={Math.max(8, h - 4)}
                rx="8"
                fill={accent.soft}
                stroke={accent.solid}
                strokeWidth={isActive ? 2.5 : 1.4}
              />
              {showFormula && (
                <text
                  x={x + w / 2}
                  y={y + h / 2 - 7}
                  textAnchor="middle"
                  fill={COLORS.textSecondary}
                  fontSize={w < 98 ? 10 : 11}
                  fontWeight="500"
                  className="font-mono-num"
                >
                  {formatNum(cell.rowVal)} × {formatNum(cell.colVal)}
                </text>
              )}
              <text
                x={x + w / 2}
                y={y + h / 2 + (showFormula ? 12 : 5)}
                textAnchor="middle"
                fill={COLORS.textPrimary}
                fontSize={w < 78 || h < 42 ? 12.5 : 16}
                fontWeight="800"
                className="font-mono-num"
              >
                {state === 'future' ? '?' : formatNum(cell.product)}
              </text>
            </g>
          );
        })}

        {/* Barra de suma final */}
        <g transform="translate(36, 286)">
          <rect
            x={0}
            y={0}
            width={W - 72}
            height={44}
            rx="12"
            fill={COLORS.emeraldSoft}
            stroke={COLORS.emerald}
            strokeWidth="1.5"
          />
          <text
            x={16}
            y={27}
            fill={COLORS.textSecondary}
            fontSize="12"
            fontWeight="600"
            className="font-mono-num"
          >
            {data.cells.length <= 4
              ? data.cells
                  .map((c) => (c.stepIndex <= activeStep || activeStep >= totalSteps - 1 ? formatNum(c.product) : '?'))
                  .join(' + ')
              : `Suma de ${revealedProducts.length} / ${data.cells.length} bloques`}
          </text>
          <text
            x={W - 88}
            y={27}
            textAnchor="end"
            fill={COLORS.emerald}
            fontSize="15"
            fontWeight="800"
            className="font-mono-num"
          >
            = {formatNum(partialSum)}
          </text>
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Descomposición de A ({data.rows.map(formatNum).join(' + ')})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Descomposición de B ({data.cols.map(formatNum).join(' + ')})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Área total = {formatNum(data.total)}
        </span>
      </div>
    </div>
  );
};
