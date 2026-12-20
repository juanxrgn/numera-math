import React from 'react';
import type { ExpectedValueData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  clamp,
  formatNum,
  formatSigned,
  type VisualizerCommonProps,
} from './vizHelpers';

export const ExpectedValueViz: React.FC<VisualizerCommonProps<ExpectedValueData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 352;

  const outcomes = data.outcomes && data.outcomes.length > 0
    ? data.outcomes
    : [{ label: 'Resultado', value: data.expectedValue, probPct: 100 }];

  const showFulcrum = activeStep >= 1 || totalSteps <= 1;
  const showStats = activeStep >= 2 || totalSteps <= 2;

  // Rango horizontal incluyendo siempre el valor esperado y todos los resultados
  const values = [...outcomes.map((o) => o.value), data.expectedValue];
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = Math.max(2, rawMax - rawMin);
  const pad = span * 0.14;
  const xMin = rawMin - pad;
  const xMax = rawMax + pad;

  const beamLeft = 56;
  const beamRight = W - 56;
  const beamW = beamRight - beamLeft;
  const beamY = 200;

  const toX = (val: number) => beamLeft + ((val - xMin) / (xMax - xMin)) * beamW;

  const maxProb = Math.max(1, ...outcomes.map((o) => o.probPct));
  const maxBarH = 110;
  const barW = clamp((beamW / Math.max(outcomes.length, 2)) * 0.34, 24, 52);

  const fulcrumX = clamp(toX(data.expectedValue), beamLeft + 18, beamRight - 18);
  const zeroVisible = xMin <= 0 && xMax >= 0;
  const zeroX = zeroVisible ? toX(0) : null;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Valor esperado como centro de gravedad para ${problemText ?? 'distribución discreta'}: E[X] = ${formatSigned(data.expectedValue, 2)}, desviación típica ${formatNum(data.stdDev, 2)}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Valor esperado E[X]: punto de equilibrio de las probabilidades
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13.5" fontWeight="800" className="font-mono-num">
          {showFulcrum ? `E[X] = ${formatSigned(data.expectedValue, 2)}` : `${outcomes.length} resultados`}
        </text>

        {/* Marca vertical de cero (punto neutro) */}
        {zeroX !== null && (
          <g>
            <line x1={zeroX} y1={56} x2={zeroX} y2={beamY + 28} stroke={COLORS.borderStrong} strokeWidth="1.2" strokeDasharray="4 4" />
            <text x={zeroX} y={50} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              0 (empate)
            </text>
          </g>
        )}

        {/* Barras verticales proporcionales a probPct en cada resultado */}
        {outcomes.map((o, idx) => {
          const cx = toX(o.value);
          const barH = Math.max(12, (Math.max(0, o.probPct) / maxProb) * maxBarH);
          const isGain = o.value > 0;
          const isLoss = o.value < 0;
          const fill = isGain ? COLORS.emeraldSoft : isLoss ? COLORS.roseSoft : COLORS.cyanSoft;
          const stroke = isGain ? COLORS.emerald : isLoss ? COLORS.rose : COLORS.cyan;
          const txt = isGain ? COLORS.emerald : isLoss ? COLORS.rose : COLORS.cyan;

          return (
            <g key={`out-${idx}`}>
              {/* Barra de peso probabilístico */}
              <rect
                x={cx - barW / 2}
                y={beamY - barH - 4}
                width={barW}
                height={barH}
                rx="8"
                fill={fill}
                stroke={stroke}
                strokeWidth="1.9"
              />
              {/* Porcentaje encima de la barra */}
              <text
                x={cx}
                y={beamY - barH - 11}
                textAnchor="middle"
                fill={txt}
                fontSize="11.5"
                fontWeight="800"
                className="font-mono-num"
              >
                {formatNum(o.probPct, 1)}%
              </text>
              {/* Valor dentro o debajo de la barra */}
              <text
                x={cx}
                y={beamY + 22}
                textAnchor="middle"
                fill={txt}
                fontSize="12"
                fontWeight="800"
                className="font-mono-num"
              >
                {o.value === 0 ? '0' : formatSigned(o.value, 2)}
              </text>
              <text
                x={cx}
                y={beamY + 37}
                textAnchor="middle"
                fill={COLORS.textMuted}
                fontSize="10"
                fontWeight="600"
              >
                {o.label.length > 16 ? `${o.label.slice(0, 15)}…` : o.label}
              </text>
            </g>
          );
        })}

        {/* Viga horizontal de equilibrio */}
        <line
          x1={beamLeft}
          y1={beamY}
          x2={beamRight}
          y2={beamY}
          stroke={COLORS.slate}
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Fulcro triangular exactamente en expectedValue */}
        <g style={{ opacity: showFulcrum ? 1 : 0.25, transition: 'opacity 320ms ease' }}>
          <line
            x1={fulcrumX}
            y1={62}
            x2={fulcrumX}
            y2={beamY - 2}
            stroke={COLORS.amber}
            strokeWidth="1.8"
            strokeDasharray="4 4"
            opacity="0.7"
          />
          <polygon
            points={`${fulcrumX},${beamY + 2} ${fulcrumX - 20},${beamY + 42} ${fulcrumX + 20},${beamY + 42}`}
            fill={COLORS.amberSoft}
            stroke={COLORS.amber}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx={fulcrumX} cy={beamY} r="5.5" fill={COLORS.bgSurfaceStrong} stroke={COLORS.amber} strokeWidth="2.4" />
          {/* Base del fulcro */}
          <rect
            x={fulcrumX - 40}
            y={beamY + 42}
            width={80}
            height={8}
            rx="4"
            fill={COLORS.bgSurfaceStrong}
            stroke={COLORS.amber}
            strokeWidth="1.3"
          />
          {/* Etiqueta E[X] centrada bajo el fulcro */}
          <rect
            x={clamp(fulcrumX - 58, 28, W - 144)}
            y={beamY + 54}
            width={116}
            height={22}
            rx="11"
            fill={COLORS.amberSoft}
            stroke={COLORS.amber}
            strokeWidth="1.3"
          />
          <text
            x={clamp(fulcrumX, 86, W - 86)}
            y={beamY + 69}
            textAnchor="middle"
            fill={COLORS.amber}
            fontSize="11"
            fontWeight="800"
            className="font-mono-num"
          >
            E[X] = {formatSigned(data.expectedValue, 2)}
          </text>
        </g>

        {/* Tarjeta inferior compacta con E[X], Varianza y Desviación típica */}
        <g style={{ opacity: showStats ? 1 : 0.35, transition: 'opacity 320ms ease' }}>
          <rect x={36} y={286} width={648} height={54} rx="14" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

          {/* E[X] */}
          <rect x={50} y={295} width={196} height={36} rx="10" fill={COLORS.amberSoft} stroke={COLORS.amber} strokeWidth="1.4" />
          <text x={64} y={310} fill={COLORS.textMuted} fontSize="9" fontWeight="700">
            ESPERANZA E[X]
          </text>
          <text x={232} y={319} textAnchor="end" fill={COLORS.amber} fontSize="14.5" fontWeight="800" className="font-mono-num">
            {formatSigned(data.expectedValue, 2)}
          </text>

          {/* Varianza */}
          <rect x={262} y={295} width={196} height={36} rx="10" fill={COLORS.bgSurfaceStrong} stroke={COLORS.violet} strokeWidth="1.2" />
          <text x={276} y={310} fill={COLORS.textMuted} fontSize="9" fontWeight="700">
            VARIANZA σ²
          </text>
          <text x={444} y={319} textAnchor="end" fill={COLORS.violet} fontSize="14.5" fontWeight="800" className="font-mono-num">
            {formatNum(data.variance, 2)}
          </text>

          {/* Desviación típica */}
          <rect x={474} y={295} width={196} height={36} rx="10" fill={COLORS.bgSurfaceStrong} stroke={COLORS.cyan} strokeWidth="1.2" />
          <text x={488} y={310} fill={COLORS.textMuted} fontSize="9" fontWeight="700">
            DESVIACIÓN σ
          </text>
          <text x={656} y={319} textAnchor="end" fill={COLORS.cyan} fontSize="14.5" fontWeight="800" className="font-mono-num">
            {formatNum(data.stdDev, 2)}
          </text>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Ganancia (+)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-rose)] bg-[var(--accent-rose-soft)]" />
          Pérdida (−)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Fulcro en E[X] ({formatSigned(data.expectedValue, 2)})
        </span>
      </div>
    </div>
  );
};
