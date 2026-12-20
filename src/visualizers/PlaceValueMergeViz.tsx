import React from 'react';
import type { PlaceValueMergeData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  getStateOpacity,
  getStepAccent,
  getStepState,
  placeLabelEs,
  type VisualizerCommonProps,
} from './vizHelpers';

export const PlaceValueMergeViz: React.FC<VisualizerCommonProps<PlaceValueMergeData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const groups = data.groups.length > 0 ? data.groups : [];
  const W = 720;
  const H = 310;
  const padX = 36;
  const count = Math.max(groups.length, 1);
  const gap = count >= 4 ? 14 : 20;
  const colW = (W - padX * 2 - gap * (count - 1)) / count;

  const maxSum = Math.max(...groups.map((g) => Math.max(g.sum, Math.abs(g.partA) + Math.abs(g.partB), 1)), 1);
  const chartTop = 58;
  const chartBottom = 200;
  const maxBarH = chartBottom - chartTop;

  const effectiveTotal = Math.max(totalSteps, groups.length);
  const currentRunning =
    activeStep >= groups.length - 1 || activeStep >= totalSteps - 1
      ? data.total
      : groups[Math.min(activeStep, groups.length - 1)]?.runningTotal ?? 0;

  const progressRatio = data.total !== 0 ? Math.min(1, Math.max(0, currentRunning / data.total)) : 1;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Fusión por valor posicional para ${problemText ?? `${data.a} + ${data.b}`}, resultado ${formatNum(data.total)}`}
      >
        {/* Encabezado */}
        <text
          x={padX}
          y={28}
          fill={COLORS.textPrimary}
          fontSize="14"
          fontWeight="700"
          className="font-display"
        >
          Fusión de izquierda a derecha
        </text>
        <text
          x={W - padX}
          y={28}
          textAnchor="end"
          fill={COLORS.textMuted}
          fontSize="12"
          className="font-mono-num"
        >
          {formatNum(data.a)} + {formatNum(data.b)} = {formatNum(data.total)}
        </text>

        {/* Línea base */}
        <line
          x1={padX - 6}
          y1={chartBottom}
          x2={W - padX + 6}
          y2={chartBottom}
          stroke={COLORS.borderStrong}
          strokeWidth="1.5"
        />

        {/* Grupos de valor posicional */}
        {groups.map((g, idx) => {
          const state = getStepState(idx, activeStep, effectiveTotal);
          const opacity = getStateOpacity(state, 0.28);
          const accent = getStepAccent(idx);
          const x = padX + idx * (colW + gap);
          const isCurrent = state === 'active';

          const sumAbs = Math.max(Math.abs(g.partA) + Math.abs(g.partB), 1);
          // Escala visual con raíz suave para que las unidades no queden microscópicas frente a millares
          const scaledTotalH = Math.max(38, Math.pow(sumAbs / maxSum, 0.38) * maxBarH);
          const hA = g.partA === 0 ? 0 : Math.max(16, (Math.abs(g.partA) / sumAbs) * scaledTotalH);
          const hB = g.partB === 0 ? 0 : Math.max(16, (Math.abs(g.partB) / sumAbs) * scaledTotalH);
          const combinedH = hA + hB;
          const barW = Math.min(colW - 22, 112);
          const barX = x + (colW - barW) / 2;
          const yBottom = chartBottom;
          const yA = yBottom - hA;
          const yB = yA - hB;

          return (
            <g
              key={`${g.place}-${idx}`}
              style={{ opacity, transition: 'opacity 320ms ease' }}
              className={state === 'active' ? 'anim-slide' : undefined}
            >
              {/* Fondo de columna activa */}
              <rect
                x={x}
                y={chartTop - 16}
                width={colW}
                height={chartBottom - chartTop + 56}
                rx="14"
                fill={isCurrent ? accent.soft : 'transparent'}
                stroke={isCurrent ? accent.solid : COLORS.borderSubtle}
                strokeWidth={isCurrent ? 1.8 : 1}
                strokeDasharray={state === 'future' ? '4 4' : undefined}
              />

              {/* Bloque A (abajo, cyan) */}
              {g.partA > 0 && (
                <g>
                  <rect
                    x={barX}
                    y={yA}
                    width={barW}
                    height={hA}
                    rx={g.partB > 0 ? 4 : 8}
                    fill={COLORS.cyanSoft}
                    stroke={COLORS.cyan}
                    strokeWidth={isCurrent ? 2 : 1.4}
                  />
                  <text
                    x={barX + barW / 2}
                    y={yA + hA / 2 + 4}
                    textAnchor="middle"
                    fill={COLORS.textPrimary}
                    fontSize={hA < 22 ? 10 : 12}
                    fontWeight="600"
                    className="font-mono-num"
                  >
                    {formatNum(g.partA)}
                  </text>
                </g>
              )}

              {/* Bloque B (arriba, amber) */}
              {g.partB > 0 && (
                <g>
                  <rect
                    x={barX}
                    y={yB - 2}
                    width={barW}
                    height={hB}
                    rx="8"
                    fill={COLORS.amberSoft}
                    stroke={COLORS.amber}
                    strokeWidth={isCurrent ? 2 : 1.4}
                  />
                  <text
                    x={barX + barW / 2}
                    y={yB - 2 + hB / 2 + 4}
                    textAnchor="middle"
                    fill={COLORS.textPrimary}
                    fontSize={hB < 22 ? 10 : 12}
                    fontWeight="600"
                    className="font-mono-num"
                  >
                    {formatNum(g.partB)}
                  </text>
                </g>
              )}

              {/* Caso ambos 0 */}
              {g.partA === 0 && g.partB === 0 && (
                <rect
                  x={barX}
                  y={chartBottom - 26}
                  width={barW}
                  height={26}
                  rx="8"
                  fill={COLORS.bgElevated}
                  stroke={COLORS.borderSubtle}
                  strokeDasharray="3 3"
                />
              )}

              {/* Suma del grupo encima */}
              <text
                x={x + colW / 2}
                y={Math.min(chartBottom - combinedH - 12, chartBottom - 34)}
                textAnchor="middle"
                fill={isCurrent ? accent.solid : COLORS.textPrimary}
                fontSize="13"
                fontWeight="700"
                className="font-mono-num"
              >
                {formatNum(g.sum)}
              </text>

              {/* Etiqueta de valor posicional */}
              <text
                x={x + colW / 2}
                y={chartBottom + 20}
                textAnchor="middle"
                fill={COLORS.textSecondary}
                fontSize="11.5"
                fontWeight="600"
              >
                {g.label || placeLabelEs(g.place)}
              </text>

              {/* Acumulado */}
              <text
                x={x + colW / 2}
                y={chartBottom + 34}
                textAnchor="middle"
                fill={COLORS.textMuted}
                fontSize="10.5"
                className="font-mono-num"
              >
                acum: {formatNum(g.runningTotal)}
              </text>

              {/* Flecha de flujo hacia el siguiente bloque */}
              {idx < groups.length - 1 && (
                <g opacity={idx < activeStep ? 0.9 : 0.35}>
                  <path
                    d={`M ${x + colW + 2} ${chartBottom - 26} L ${x + colW + gap - 2} ${chartBottom - 26}`}
                    stroke={COLORS.emerald}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${x + colW + gap - 6} ${chartBottom - 30} L ${x + colW + gap - 2} ${chartBottom - 26} L ${x + colW + gap - 6} ${chartBottom - 22}`}
                    fill="none"
                    stroke={COLORS.emerald}
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              )}
            </g>
          );
        })}

        {/* Barra de total acumulado */}
        <g transform={`translate(${padX}, 256)`}>
          <text x={0} y={0} fill={COLORS.textMuted} fontSize="11" fontWeight="600">
            TOTAL ACUMULADO
          </text>
          <text
            x={W - padX * 2}
            y={0}
            textAnchor="end"
            fill={COLORS.emerald}
            fontSize="14"
            fontWeight="700"
            className="font-mono-num"
          >
            {formatNum(currentRunning)} / {formatNum(data.total)}
          </text>
          <rect
            x={0}
            y={10}
            width={W - padX * 2}
            height={14}
            rx="7"
            fill={COLORS.bgElevated}
            stroke={COLORS.borderSubtle}
          />
          <rect
            x={0}
            y={10}
            width={Math.max(12, (W - padX * 2) * progressRatio)}
            height={14}
            rx="7"
            fill={COLORS.emerald}
            style={{ transition: 'width 400ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Primer sumando ({formatNum(data.a)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Segundo sumando ({formatNum(data.b)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--accent-emerald)]" />
          Acumulado parcial
        </span>
      </div>
    </div>
  );
};
