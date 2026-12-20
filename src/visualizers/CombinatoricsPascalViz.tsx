import React from 'react';
import type { CombinatoricsPascalData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  type VisualizerCommonProps,
} from './vizHelpers';

function factorial(num: number): number {
  let acc = 1;
  for (let i = 2; i <= num; i++) acc *= i;
  return acc;
}

function buildPascalFallback(maxRow: number): number[][] {
  const rows: number[][] = [];
  for (let r = 0; r <= maxRow; r++) {
    const row: number[] = [];
    for (let c = 0; c <= r; c++) {
      if (c === 0 || c === r) row.push(1);
      else row.push(rows[r - 1][c - 1] + rows[r - 1][c]);
    }
    rows.push(row);
  }
  return rows;
}

export const CombinatoricsPascalViz: React.FC<VisualizerCommonProps<CombinatoricsPascalData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 356;

  const targetN = Math.max(0, Math.floor(data.n));
  const targetK = Math.max(0, Math.min(targetN, Math.floor(data.k)));
  const maxDisplayRows = 11;

  const rawRows =
    data.pascalRows && data.pascalRows.length > 0
      ? data.pascalRows
      : buildPascalFallback(Math.min(targetN, maxDisplayRows - 1));
  const rows = rawRows.slice(0, maxDisplayRows);
  const numRows = rows.length;

  const showRow = activeStep >= 0;
  const showParents = activeStep >= 1 || totalSteps <= 1;
  const showResult = activeStep >= 2 || totalSteps <= 2;

  // Geometría centrada del triángulo a la izquierda
  const triCenterX = 248;
  const topY = 66;
  const maxTriW = 418;
  const maxTriH = 262;
  const rowStepY = numRows > 1 ? Math.min(26, maxTriH / (numRows - 1)) : 28;
  const colStepX = numRows > 1 ? Math.min(40, maxTriW / Math.max(1, numRows - 0.5)) : 40;
  const cellR = Math.max(11.5, Math.min(16, Math.min(colStepX * 0.44, rowStepY * 0.48)));

  const getCellPos = (r: number, c: number) => ({
    x: triCenterX + (c - r / 2) * colStepX,
    y: topY + r * rowStepY,
  });

  const targetInTriangle = targetN < numRows && targetK <= targetN;
  const hasLeftParent = targetInTriangle && targetN > 0 && targetK - 1 >= 0;
  const hasRightParent = targetInTriangle && targetN > 0 && targetK <= targetN - 1;

  const nCrVal =
    targetInTriangle && rows[targetN]?.[targetK] !== undefined
      ? rows[targetN][targetK]
      : data.mode === 'combinations'
        ? data.result
        : targetN <= 20
          ? Math.round(factorial(targetN) / (factorial(targetK) * factorial(targetN - targetK)))
          : data.result;

  const nPrVal =
    data.mode === 'permutations'
      ? data.result
      : targetN <= 18
        ? Math.round(nCrVal * factorial(targetK))
        : nCrVal;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Triángulo de Pascal para ${problemText ?? `n = ${targetN}, k = ${targetK}`}: C(${targetN}, ${targetK}) = ${formatNum(nCrVal)}`}
      >
        {/* Encabezado */}
        <text x={32} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Triángulo de Pascal y combinatoria ({data.mode === 'permutations' ? 'importa el orden' : 'sin orden'})
        </text>
        <text x={W - 32} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13.5" fontWeight="800" className="font-mono-num">
          {data.mode === 'permutations' ? `P(${targetN},${targetK})` : `C(${targetN},${targetK})`} = {formatNum(data.result)}
        </text>

        {/* Subtítulo discreto */}
        <text x={triCenterX} y={47} textAnchor="middle" fill={COLORS.textMuted} fontSize="10" fontWeight="700">
          {targetInTriangle ? `FILA n = ${targetN} · POSICIÓN k = ${targetK}` : `PRIMERAS ${numRows} FILAS (n = ${targetN} FUERA DEL MAPA)`}
        </text>

        {/* Conexiones de los dos padres hacia C(n, k) */}
        {targetInTriangle && showParents && (
          <g>
            {hasLeftParent && (() => {
              const p = getCellPos(targetN - 1, targetK - 1);
              const t = getCellPos(targetN, targetK);
              return (
                <line
                  x1={p.x}
                  y1={p.y + cellR - 1}
                  x2={t.x - 4}
                  y2={t.y - cellR + 1}
                  stroke={COLORS.cyan}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className="anim-draw"
                />
              );
            })()}
            {hasRightParent && (() => {
              const p = getCellPos(targetN - 1, targetK);
              const t = getCellPos(targetN, targetK);
              return (
                <line
                  x1={p.x}
                  y1={p.y + cellR - 1}
                  x2={t.x + 4}
                  y2={t.y - cellR + 1}
                  stroke={COLORS.amber}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className="anim-draw"
                />
              );
            })()}
          </g>
        )}

        {/* Celdas del Triángulo de Pascal */}
        {rows.map((row, r) => {
          const isTargetRow = r === targetN && showRow;
          const rowStart = getCellPos(r, 0);
          return (
            <g key={`row-${r}`}>
              {/* Etiqueta de fila discreta a la izquierda */}
              <text
                x={Math.max(18, rowStart.x - cellR - 16)}
                y={rowStart.y + 3.5}
                textAnchor="end"
                fill={isTargetRow ? COLORS.emerald : COLORS.textMuted}
                fontSize={isTargetRow ? 10.5 : 9}
                fontWeight={isTargetRow ? 800 : 600}
                className="font-mono-num"
              >
                n={r}
              </text>

              {row.map((val, c) => {
                const pos = getCellPos(r, c);
                const isTarget = r === targetN && c === targetK;
                const isParentLeft = showParents && r === targetN - 1 && c === targetK - 1;
                const isParentRight = showParents && r === targetN - 1 && c === targetK;
                const isHighlighted = isTarget || isParentLeft || isParentRight;

                let fill: string = isTargetRow ? COLORS.bgSurfaceStrong : COLORS.bgElevated;
                let stroke: string = isTargetRow ? COLORS.borderStrong : COLORS.borderSubtle;
                let textFill: string = isTargetRow ? COLORS.textPrimary : COLORS.textSecondary;
                let sw = isTargetRow ? 1.4 : 0.9;
                let opacity = r <= targetN || !targetInTriangle ? 1 : 0.34;

                if (isTarget && showResult) {
                  fill = COLORS.emeraldSoft;
                  stroke = COLORS.emerald;
                  textFill = COLORS.emerald;
                  sw = 2.4;
                  opacity = 1;
                } else if (isParentLeft) {
                  fill = COLORS.cyanSoft;
                  stroke = COLORS.cyan;
                  textFill = COLORS.cyan;
                  sw = 2.1;
                  opacity = 1;
                } else if (isParentRight) {
                  fill = COLORS.amberSoft;
                  stroke = COLORS.amber;
                  textFill = COLORS.amber;
                  sw = 2.1;
                  opacity = 1;
                }

                const label = String(val);
                const fontSize = label.length >= 4 ? 7.8 : label.length === 3 ? 9 : label.length === 2 ? 10.2 : 11;
                const pillW = Math.max(cellR * 2, label.length * 7 + 8);
                const pillH = cellR * 1.9;

                return (
                  <g key={`c-${r}-${c}`} style={{ opacity, transition: 'opacity 280ms ease' }}>
                    <rect
                      x={pos.x - pillW / 2}
                      y={pos.y - pillH / 2}
                      width={pillW}
                      height={pillH}
                      rx={pillH / 2}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={sw}
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 3.6}
                      textAnchor="middle"
                      fill={textFill}
                      fontSize={fontSize}
                      fontWeight={isHighlighted || isTargetRow ? 800 : 600}
                      className="font-mono-num"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Panel derecho con fórmula, suma de padres, nCr y nPr */}
        <g transform="translate(476, 56)">
          <rect width={220} height={272} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

          <text x={18} y={24} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            FÓRMULA Y RESULTADO
          </text>

          {/* Tarjeta de fórmula */}
          <rect x={16} y={36} width={188} height={46} rx="11" fill={COLORS.bgSurfaceStrong} stroke={COLORS.borderStrong} strokeWidth="1.2" />
          <text x={110} y={56} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            {data.mode === 'permutations' ? 'VARIACIONES / PERMUTACIONES' : 'COMBINACIONES'}
          </text>
          <text x={110} y={73} textAnchor="middle" fill={COLORS.textPrimary} fontSize="11.5" fontWeight="800" className="font-mono-num">
            {data.formulaText || (data.mode === 'permutations' ? `${targetN}! / (${targetN}−${targetK})!` : `${targetN}! / (${targetK}!·(${targetN}−${targetK})!)`)}
          </text>

          {/* Regla de suma de Pascal */}
          <g style={{ opacity: showParents ? 1 : 0.34, transition: 'opacity 300ms ease' }}>
            <text x={18} y={106} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              REGLA DE PASCAL
            </text>
            {targetInTriangle && targetN > 0 && hasLeftParent && hasRightParent ? (
              <g>
                <rect x={16} y={114} width={188} height={36} rx="10" fill={COLORS.bgSurfaceStrong} stroke={COLORS.borderSubtle} />
                <text x={110} y={136} textAnchor="middle" fontSize="12.5" fontWeight="800" className="font-mono-num">
                  <tspan fill={COLORS.cyan}>{rows[targetN - 1][targetK - 1]}</tspan>
                  <tspan fill={COLORS.textMuted}> + </tspan>
                  <tspan fill={COLORS.amber}>{rows[targetN - 1][targetK]}</tspan>
                  <tspan fill={COLORS.textMuted}> = </tspan>
                  <tspan fill={COLORS.emerald}>{rows[targetN][targetK]}</tspan>
                </text>
              </g>
            ) : (
              <g>
                <rect x={16} y={114} width={188} height={36} rx="10" fill={COLORS.bgSurfaceStrong} stroke={COLORS.borderSubtle} />
                <text x={110} y={136} textAnchor="middle" fill={COLORS.textSecondary} fontSize="11" fontWeight="700">
                  {targetK === 0 || targetK === targetN ? 'Borde del triángulo = 1' : `C(${targetN}, ${targetK}) = ${formatNum(nCrVal)}`}
                </text>
              </g>
            )}
          </g>

          {/* Tarjeta nCr */}
          <g style={{ opacity: showResult ? 1 : 0.38, transition: 'opacity 320ms ease' }}>
            <rect
              x={16}
              y={164}
              width={188}
              height={46}
              rx="12"
              fill={data.mode === 'combinations' ? COLORS.emeraldSoft : COLORS.bgSurfaceStrong}
              stroke={data.mode === 'combinations' ? COLORS.emerald : COLORS.borderSubtle}
              strokeWidth={data.mode === 'combinations' ? 1.8 : 1.1}
            />
            <text x={28} y={183} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              nCr (sin orden)
            </text>
            <text x={190} y={196} textAnchor="end" fill={data.mode === 'combinations' ? COLORS.emerald : COLORS.textPrimary} fontSize="17" fontWeight="800" className="font-mono-num">
              {formatNum(nCrVal)}
            </text>
          </g>

          {/* Tarjeta nPr */}
          <g style={{ opacity: showResult ? 1 : 0.38, transition: 'opacity 320ms ease' }}>
            <rect
              x={16}
              y={216}
              width={188}
              height={46}
              rx="12"
              fill={data.mode === 'permutations' ? COLORS.emeraldSoft : COLORS.bgSurfaceStrong}
              stroke={data.mode === 'permutations' ? COLORS.emerald : COLORS.borderSubtle}
              strokeWidth={data.mode === 'permutations' ? 1.8 : 1.1}
            />
            <text x={28} y={235} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              nPr (con orden)
            </text>
            <text x={190} y={248} textAnchor="end" fill={data.mode === 'permutations' ? COLORS.emerald : COLORS.textPrimary} fontSize="17" fontWeight="800" className="font-mono-num">
              {formatNum(nPrVal)}
            </text>
          </g>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Padre izquierdo C(n−1, k−1)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Padre derecho C(n−1, k)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Celda elegida C({targetN}, {targetK})
        </span>
      </div>
    </div>
  );
};
