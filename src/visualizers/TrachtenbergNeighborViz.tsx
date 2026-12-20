import React from 'react';
import type { TrachtenbergNeighborData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  getStateOpacity,
  type VisualizerCommonProps,
} from './vizHelpers';

export const TrachtenbergNeighborViz: React.FC<VisualizerCommonProps<TrachtenbergNeighborData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 342;
  const padX = 36;

  const digits = data.paddedDigits.length > 0 ? data.paddedDigits : [0];
  const nDigits = digits.length;

  const gap = nDigits >= 8 ? 6 : 10;
  const cellW = Math.min(68, (W - padX * 2 - 40 - gap * (nDigits - 1)) / nDigits);
  const cellH = 56;
  const stripW = cellW * nDigits + gap * (nDigits - 1);
  const stripX = (W - stripW) / 2;
  const topY = 82;
  const botY = 236;

  // Determinar paso Trachtenberg activo
  const matchingIdx = data.steps.findIndex((s) => s.stepIndex === activeStep);
  const isFinal = activeStep >= totalSteps - 1 && totalSteps > 1;
  const activeStepObj =
    matchingIdx >= 0
      ? data.steps[matchingIdx]
      : isFinal
      ? data.steps[data.steps.length - 1]
      : activeStep > 0 && data.steps.length > 0
      ? data.steps[Math.min(activeStep - 1, data.steps.length - 1)]
      : null;

  // Índice de izquierda a derecha en paddedDigits
  const activePos = activeStepObj ? nDigits - 1 - activeStepObj.digitIndexFromRight : -1;
  const neighborPos = activePos >= 0 && activePos + 1 < nDigits ? activePos + 1 : -1;

  // Resultado construyéndose de derecha a izquierda
  const resultDigits = new Map<number, { digit: number; isDone: boolean; isCurrent: boolean }>();
  data.steps.forEach((s) => {
    const pos = nDigits - 1 - s.digitIndexFromRight;
    if (s.stepIndex <= activeStep || isFinal) {
      resultDigits.set(pos, {
        digit: s.digitOut,
        isDone: s.stepIndex < activeStep || isFinal,
        isCurrent: s.stepIndex === activeStep && !isFinal,
      });
    }
  });

  // Calcular ventana óptica deslizante que cubre dígito activo + vecino derecho
  const lensX =
    activePos >= 0
      ? stripX + activePos * (cellW + gap) - 8
      : -100;
  const lensW =
    neighborPos >= 0 ? cellW * 2 + gap + 16 : cellW + 16;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Método Trachtenberg para ${problemText ?? `${data.multiplicand} × ${data.multiplier}`}: resultado ${formatNum(data.total)}`}
      >
        {/* Encabezado */}
        <text x={padX} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Regla Trachtenberg (×{data.multiplier}) · Ventana deslizante
        </text>
        <text x={W - padX} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13" fontWeight="700" className="font-mono-num">
          {formatNum(data.multiplicand)} × {data.multiplier} = {formatNum(data.total)}
        </text>

        {/* Píldora de regla */}
        <g transform={`translate(${padX}, 40)`}>
          <rect
            width={W - padX * 2}
            height={26}
            rx="13"
            fill={COLORS.violetSoft}
            stroke={COLORS.violet}
            strokeWidth="1.2"
          />
          <text
            x={(W - padX * 2) / 2}
            y={17}
            textAnchor="middle"
            fill={COLORS.violet}
            fontSize="11.5"
            fontWeight="700"
          >
            {data.ruleSummary}
          </text>
        </g>

        {/* Ventana óptica deslizante detrás de los dígitos activos */}
        {activePos >= 0 && (
          <g style={{ transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
            <rect
              x={lensX}
              y={topY - 8}
              width={lensW}
              height={cellH + 16}
              rx="16"
              fill={COLORS.cyanSoft}
              stroke={COLORS.cyan}
              strokeWidth="1.8"
              strokeDasharray={isFinal ? undefined : '5 3'}
            />
          </g>
        )}

        {/* Cinta superior: paddedDigits */}
        {digits.map((digit, idx) => {
          const x = stripX + idx * (cellW + gap);
          const isCurrent = idx === activePos;
          const isNeighbor = idx === neighborPos;
          const isLeadingPad = idx === 0 && digit === 0;

          const borderColor = isCurrent
            ? COLORS.cyan
            : isNeighbor
            ? COLORS.amber
            : COLORS.borderStrong;
          const fillColor = isCurrent
            ? COLORS.cyanSoft
            : isNeighbor
            ? COLORS.amberSoft
            : COLORS.bgSurfaceStrong;

          return (
            <g key={`d-${idx}`}>
              <rect
                x={x}
                y={topY}
                width={cellW}
                height={cellH}
                rx="12"
                fill={fillColor}
                stroke={borderColor}
                strokeWidth={isCurrent || isNeighbor ? 2.4 : 1.2}
                strokeDasharray={isLeadingPad && !isCurrent ? '4 3' : undefined}
              />
              <text
                x={x + cellW / 2}
                y={topY + cellH / 2 + 8}
                textAnchor="middle"
                fill={isCurrent ? COLORS.cyan : isNeighbor ? COLORS.amber : isLeadingPad ? COLORS.textMuted : COLORS.textPrimary}
                fontSize={cellW < 46 ? 18 : 24}
                fontWeight="800"
                className="font-mono-num"
              >
                {digit}
              </text>
              {/* Etiqueta superior de rol */}
              {(isCurrent || isNeighbor) && (
                <text
                  x={x + cellW / 2}
                  y={topY - 13}
                  textAnchor="middle"
                  fill={isCurrent ? COLORS.cyan : COLORS.amber}
                  fontSize="9.5"
                  fontWeight="800"
                >
                  {isCurrent ? 'DÍGITO' : 'VECINO'}
                </text>
              )}
              {isLeadingPad && !isCurrent && (
                <text
                  x={x + cellW / 2}
                  y={topY + cellH + 14}
                  textAnchor="middle"
                  fill={COLORS.textMuted}
                  fontSize="9"
                  fontWeight="600"
                >
                  0 guía
                </text>
              )}
            </g>
          );
        })}

        {/* Tarjeta central con fórmula del paso y acarreo */}
        <g transform={`translate(${padX + 24}, 158)`}>
          <rect
            width={W - padX * 2 - 48}
            height={56}
            rx="14"
            fill={COLORS.bgElevated}
            stroke={activeStepObj ? COLORS.cyan : COLORS.borderSubtle}
            strokeWidth={activeStepObj ? 1.6 : 1.2}
          />
          {activeStepObj ? (
            <>
              <text x={20} y={21} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
                {isFinal ? 'ÚLTIMA ETAPA · RESULTADO COMPLETO' : `FÓRMULA ACTIVA (ACARREO ENTRANTE: ${activeStepObj.carryIn})`}
              </text>
              <text
                x={20}
                y={42}
                fill={COLORS.textPrimary}
                fontSize="14.5"
                fontWeight="800"
                className="font-mono-num"
              >
                {activeStepObj.formula} = {activeStepObj.rawValue}
              </text>

              {/* Badges de dígito escrito y acarreo saliente */}
              <g transform={`translate(${W - padX * 2 - 228}, 11)`}>
                <rect width={82} height={34} rx="9" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.4" />
                <text x={41} y={13} textAnchor="middle" fill={COLORS.textMuted} fontSize="8.5" fontWeight="700">
                  ESCRIBE
                </text>
                <text x={41} y={29} textAnchor="middle" fill={COLORS.emerald} fontSize="14.5" fontWeight="800" className="font-mono-num">
                  {activeStepObj.digitOut}
                </text>
              </g>
              <g transform={`translate(${W - padX * 2 - 138}, 11)`}>
                <rect width={82} height={34} rx="9" fill={activeStepObj.carryOut > 0 ? COLORS.roseSoft : COLORS.bgSurfaceStrong} stroke={activeStepObj.carryOut > 0 ? COLORS.rose : COLORS.borderSubtle} strokeWidth="1.4" />
                <text x={41} y={13} textAnchor="middle" fill={COLORS.textMuted} fontSize="8.5" fontWeight="700">
                  LLEVA
                </text>
                <text x={41} y={29} textAnchor="middle" fill={activeStepObj.carryOut > 0 ? COLORS.rose : COLORS.textMuted} fontSize="14.5" fontWeight="800" className="font-mono-num">
                  {activeStepObj.carryOut}
                </text>
              </g>
            </>
          ) : (
            <text
              x={(W - padX * 2 - 48) / 2}
              y={33}
              textAnchor="middle"
              fill={COLORS.textSecondary}
              fontSize="13"
              fontWeight="600"
            >
              Avanza paso a paso para deslizar la ventana óptica de derecha a izquierda →
            </text>
          )}
        </g>

        {/* Cinta inferior: resultado construyéndose de derecha a izquierda */}
        <text x={stripX} y={botY - 8} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
          RESULTADO (CONSTRUCCIÓN ← DERECHA A IZQUIERDA)
        </text>
        {digits.map((_, idx) => {
          const x = stripX + idx * (cellW + gap);
          const entry = resultDigits.get(idx);
          const opacity = entry ? getStateOpacity(entry.isCurrent ? 'active' : 'done', 0.25) : 0.35;
          const isCurrent = entry?.isCurrent ?? false;

          return (
            <g
              key={`r-${idx}`}
              style={{ opacity, transition: 'opacity 300ms ease' }}
              className={isCurrent ? 'anim-pop' : undefined}
            >
              <rect
                x={x}
                y={botY}
                width={cellW}
                height={52}
                rx="12"
                fill={isCurrent ? COLORS.emeraldSoft : entry ? COLORS.bgSurfaceStrong : COLORS.bgElevated}
                stroke={isCurrent ? COLORS.emerald : entry ? COLORS.emerald : COLORS.borderSubtle}
                strokeWidth={isCurrent ? 2.4 : entry ? 1.5 : 1}
                strokeDasharray={entry ? undefined : '4 3'}
              />
              <text
                x={x + cellW / 2}
                y={botY + 33}
                textAnchor="middle"
                fill={entry ? (isCurrent ? COLORS.emerald : COLORS.textPrimary) : COLORS.textMuted}
                fontSize={cellW < 46 ? 18 : 22}
                fontWeight="800"
                className="font-mono-num"
              >
                {entry ? entry.digit : '·'}
              </text>
            </g>
          );
        })}

        {/* Línea final con total exacto */}
        <text
          x={W / 2}
          y={322}
          textAnchor="middle"
          fill={isFinal ? COLORS.emerald : COLORS.textMuted}
          fontSize="13.5"
          fontWeight="800"
          className="font-mono-num"
        >
          Total exacto: {formatNum(data.total)}
        </text>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Dígito activo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Vecino derecho
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-rose)] bg-[var(--accent-rose-soft)]" />
          Acarreo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Cifra del producto
        </span>
      </div>
    </div>
  );
};
