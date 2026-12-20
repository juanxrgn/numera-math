import React from 'react';
import type { HalvingDoublingData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  getStateOpacity,
  getStepAccent,
  getStepState,
  type VisualizerCommonProps,
} from './vizHelpers';

export const HalvingDoublingViz: React.FC<VisualizerCommonProps<HalvingDoublingData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const stages = data.stages;
  const count = Math.max(stages.length, 1);
  const W = 720;
  const H = data.extraRemainderNote ? 328 : 298;
  const padX = 32;
  const gap = count >= 4 ? 18 : 28;
  const cellW = (W - padX * 2 - gap * (count - 1)) / count;
  const boxTop = 64;
  const boxH = 152;

  const effTotal = Math.max(totalSteps, stages.length);

  // Para que el área visual sea idéntica (rectW * rectH = constante), normalizamos con raíz
  const baseArea = (cellW * 0.72) * (boxH * 0.44);
  const ratios = stages.map((s) => Math.max(s.a, 0.2) / Math.max(s.b, 0.2));
  const minLogR = Math.min(...ratios.map((r) => Math.log(r)));
  const maxLogR = Math.max(...ratios.map((r) => Math.log(r)));
  const midLogR = (minLogR + maxLogR) / 2;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Doblar y dividir a la mitad para ${problemText ?? ''}, área constante igual a ${formatNum(data.total)}`}
      >
        {/* Encabezado */}
        <text x={padX} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Área invariante: mitad de alto × doble de ancho
        </text>
        <text x={W - padX} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="12.5" fontWeight="700" className="font-mono-num">
          Producto = {formatNum(data.total)}
        </text>

        {stages.map((st, idx) => {
          const x = padX + idx * (cellW + gap);
          const cx = x + cellW / 2;
          const cy = boxTop + boxH / 2;
          const state = getStepState(st.stepIndex, activeStep, effTotal);
          const accent = getStepAccent(idx);
          const opacity = getStateOpacity(state, 0.28);
          const isActive = state === 'active';

          // Proyección logarítmica simétrica manteniendo el área constante
          const logDiff = Math.log(Math.max(st.a, 0.2) / Math.max(st.b, 0.2)) - midLogR;
          const aspect = Math.exp(Math.max(-1.05, Math.min(1.05, logDiff * 0.42)));
          let rectH = Math.sqrt(baseArea * aspect);
          let rectW = baseArea / rectH;

          // Ajuste seguro dentro de la columna
          const maxRW = cellW - 22;
          const maxRH = boxH - 28;
          const fit = Math.min(1, maxRW / rectW, maxRH / rectH);
          rectW = Math.max(42, rectW * fit);
          rectH = Math.max(30, rectH * fit);

          return (
            <g key={`stage-${idx}`} style={{ opacity, transition: 'opacity 320ms ease' }}>
              {/* Fondo sutil */}
              <rect
                x={x}
                y={boxTop - 10}
                width={cellW}
                height={boxH + 46}
                rx="14"
                fill={isActive ? accent.soft : 'transparent'}
                stroke={isActive ? accent.solid : COLORS.borderSubtle}
                strokeWidth={isActive ? 1.8 : 1}
              />

              {/* Rectángulo con área constante */}
              <rect
                x={cx - rectW / 2}
                y={cy - rectH / 2 - 4}
                width={rectW}
                height={rectH}
                rx="8"
                fill={isActive ? accent.soft : COLORS.cyanSoft}
                stroke={isActive ? accent.solid : COLORS.cyan}
                strokeWidth={isActive ? 2.4 : 1.6}
                className={isActive ? 'anim-pop' : undefined}
              />

              {/* Operación dentro del rectángulo */}
              <text
                x={cx}
                y={cy + 1}
                textAnchor="middle"
                fill={COLORS.textPrimary}
                fontSize={rectW < 76 ? 11.5 : 13.5}
                fontWeight="800"
                className="font-mono-num"
              >
                {formatNum(st.a)} × {formatNum(st.b)}
              </text>

              {/* Área igual debajo */}
              <text
                x={cx}
                y={boxTop + boxH + 10}
                textAnchor="middle"
                fill={COLORS.emerald}
                fontSize="12"
                fontWeight="700"
                className="font-mono-num"
              >
                = {formatNum(st.product)}
              </text>

              {/* Etiqueta de transformación */}
              <text
                x={cx}
                y={boxTop + boxH + 26}
                textAnchor="middle"
                fill={COLORS.textMuted}
                fontSize="10.5"
                fontWeight="600"
              >
                {st.operationLabel || (idx === 0 ? 'Original' : '÷2 / ×2')}
              </text>

              {/* Signo '=' entre etapas */}
              {idx < stages.length - 1 && (
                <text
                  x={x + cellW + gap / 2}
                  y={cy + 4}
                  textAnchor="middle"
                  fill={COLORS.amber}
                  fontSize="18"
                  fontWeight="800"
                >
                  =
                </text>
              )}
            </g>
          );
        })}

        {/* Nota de resto extra si la división por 2 no era exacta */}
        {data.extraRemainderNote && (
          <g transform={`translate(${padX}, 268)`}>
            <rect
              x={0}
              y={0}
              width={W - padX * 2}
              height={36}
              rx="10"
              fill={COLORS.amberSoft}
              stroke={COLORS.amber}
              strokeWidth="1.2"
            />
            <text
              x={(W - padX * 2) / 2}
              y={23}
              textAnchor="middle"
              fill={COLORS.textPrimary}
              fontSize="12"
              fontWeight="600"
              className="font-mono-num"
            >
              Ajuste: {data.extraRemainderNote}
            </text>
          </g>
        )}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Rectángulo de área constante
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--accent-emerald)]" />
          Producto invariante ({formatNum(data.total)})
        </span>
      </div>
    </div>
  );
};
