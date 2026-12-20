import React from 'react';
import type { FermiScaleData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  clamp,
  formatNum,
  type VisualizerCommonProps,
} from './vizHelpers';

export const FermiScaleViz: React.FC<VisualizerCommonProps<FermiScaleData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 330;
  const lineLeft = 64;
  const lineRight = W - 64;
  const lineW = lineRight - lineLeft;
  const lineY = 166;

  const isPow2 = data.mode === 'power2';
  const showDetail = activeStep >= 1 || totalSteps <= 1;
  const showSummary = activeStep >= Math.max(totalSteps - 1, 1) || totalSteps <= 1;

  const markers = data.markers.length > 0 ? data.markers : [];
  // Ordenar por posición para alternar filas y evitar solapamientos
  const sorted = [...markers].sort((a, b) => a.positionRatio - b.positionRatio);

  const errorPct =
    data.exactResult !== 0
      ? Math.abs((data.mentalApprox - data.exactResult) / data.exactResult) * 100
      : 0;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Escala logarítmica Fermi para ${problemText ?? (isPow2 ? `2^${data.input}` : `log10(${data.input})`)}: aproximación ${formatNum(data.mentalApprox, 3)}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          {isPow2 ? 'Escala logarítmica: potencia de 2 (2¹⁰ ≈ 10³)' : 'Escala logarítmica: característica y mantisa (log₁₀)'}
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13" fontWeight="800" className="font-mono-num">
          ≈ {formatNum(data.mentalApprox, 3)}
        </text>

        {/* Banner de equivalencia clave */}
        <g transform="translate(36, 44)">
          <rect
            width={W - 72}
            height={30}
            rx="15"
            fill={isPow2 ? COLORS.violetSoft : COLORS.cyanSoft}
            stroke={isPow2 ? COLORS.violet : COLORS.cyan}
            strokeWidth="1.2"
          />
          <text
            x={(W - 72) / 2}
            y={19.5}
            textAnchor="middle"
            fill={isPow2 ? COLORS.violet : COLORS.cyan}
            fontSize="12"
            fontWeight="700"
            className="font-mono-num"
          >
            {isPow2
              ? 'Ancla mental: 2¹⁰ = 1.024 ≈ 10³ (un millar, error ≈ 2,4%)'
              : `Descomposición: log₁₀(${formatNum(data.input)}) = característica + log₁₀(mantisa)`}
          </text>
        </g>

        {/* Pista horizontal de escala logarítmica */}
        <g>
          <rect
            x={lineLeft}
            y={lineY - 6}
            width={lineW}
            height={12}
            rx="6"
            fill={COLORS.bgElevated}
            stroke={COLORS.borderStrong}
            strokeWidth="1.2"
          />
          {/* Gradiente de progreso visual hasta el último marcador destacado */}
          {(() => {
            const hl = sorted.find((m) => m.highlight) ?? sorted[sorted.length - 1];
            const ratio = hl ? clamp(hl.positionRatio, 0, 1) : 0.6;
            return (
              <rect
                x={lineLeft}
                y={lineY - 6}
                width={Math.max(12, lineW * ratio)}
                height={12}
                rx="6"
                fill={COLORS.cyanSoft}
                stroke={COLORS.cyan}
                strokeWidth="1.4"
                style={{ transition: 'width 400ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            );
          })()}

          {/* Ticks sutiles cada 10% */}
          {Array.from({ length: 11 }, (_, i) => {
            const tx = lineLeft + (i / 10) * lineW;
            return (
              <line
                key={`tk-${i}`}
                x1={tx}
                y1={lineY - 10}
                x2={tx}
                y2={lineY + 10}
                stroke={COLORS.borderSubtle}
                strokeWidth="1"
              />
            );
          })}
        </g>

        {/* Marcadores posicionados por positionRatio (0..1) con alternancia vertical anti-solapamiento */}
        {sorted.map((m, idx) => {
          const r = clamp(m.positionRatio, 0, 1);
          const x = lineLeft + r * lineW;
          const isTop = idx % 2 === 0;
          const isHL = Boolean(m.highlight);

          const color = isHL ? COLORS.emerald : idx === 0 ? COLORS.cyan : COLORS.violet;
          const soft = isHL ? COLORS.emeraldSoft : idx === 0 ? COLORS.cyanSoft : COLORS.violetSoft;
          const stemLen = isHL ? 38 : 26;
          const cardY = isTop ? lineY - stemLen - 42 : lineY + stemLen;
          const cardW = Math.max(92, Math.max(m.label.length, m.valueText.length) * 7.2 + 18);
          const cardX = clamp(x - cardW / 2, 20, W - 20 - cardW);

          return (
            <g
              key={`m-${idx}`}
              style={{ opacity: showDetail || idx === 0 || isHL ? 1 : 0.35, transition: 'opacity 300ms ease' }}
              className={isHL ? 'anim-pop' : undefined}
            >
              <line
                x1={x}
                y1={isTop ? lineY - 7 : lineY + 7}
                x2={x}
                y2={isTop ? cardY + 42 : cardY}
                stroke={color}
                strokeWidth={isHL ? 2.4 : 1.6}
                strokeDasharray={isHL ? undefined : '3 2'}
              />
              <circle
                cx={x}
                cy={lineY}
                r={isHL ? 8.5 : 6}
                fill={COLORS.bgSurfaceStrong}
                stroke={color}
                strokeWidth={isHL ? 3 : 2}
              />

              {/* Tarjeta del marcador */}
              <rect
                x={cardX}
                y={cardY}
                width={cardW}
                height={42}
                rx="10"
                fill={isHL ? soft : COLORS.bgSurfaceStrong}
                stroke={color}
                strokeWidth={isHL ? 2 : 1.2}
              />
              <text
                x={cardX + cardW / 2}
                y={cardY + 16}
                textAnchor="middle"
                fill={color}
                fontSize="11"
                fontWeight="800"
                className="font-mono-num"
              >
                {m.exponentLabel}
              </text>
              <text
                x={cardX + cardW / 2}
                y={cardY + 32}
                textAnchor="middle"
                fill={COLORS.textPrimary}
                fontSize="10.5"
                fontWeight="700"
                className="font-mono-num"
              >
                {m.valueText}
              </text>
            </g>
          );
        })}

        {/* Tarjeta inferior comparando aproximación mental vs exacto */}
        <g transform="translate(36, 256)" style={{ opacity: showSummary ? 1 : 0.4, transition: 'opacity 320ms ease' }}>
          <rect width={648} height={58} rx="14" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

          <text x={20} y={24} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            RESUMEN DE ESTIMACIÓN FERMI
          </text>
          <text x={20} y={44} fill={COLORS.textPrimary} fontSize="12.5" fontWeight="700">
            {data.summaryText}
          </text>

          {/* Comparativa compacta a la derecha */}
          <g transform="translate(426, 9)">
            <rect width={206} height={40} rx="10" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.5" />
            <text x={12} y={17} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              MENTAL / EXACTO (err. {formatNum(errorPct, 2)}%)
            </text>
            <text x={12} y={33} fill={COLORS.emerald} fontSize="12.5" fontWeight="800" className="font-mono-num">
              {formatNum(data.mentalApprox, 3)} vs {formatNum(data.exactResult, 3)}
            </text>
          </g>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-cyan)]" />
          Referencia inicial
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-violet)]" />
          {isPow2 ? 'Ancla 2¹⁰ ≈ 10³' : 'Orden intermedio'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-emerald)]" />
          Resultado estimado ({formatNum(data.mentalApprox, 3)})
        </span>
      </div>
    </div>
  );
};
