import React from 'react';
import type { CompoundBarData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  formatSigned,
  type VisualizerCommonProps,
} from './vizHelpers';

export const CompoundBarViz: React.FC<VisualizerCommonProps<CompoundBarData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 342;

  const base = Math.max(Math.abs(data.baseValue), 1e-6);
  const pct1 = 100 + data.change1Pct;
  const pctFinal = 100 + data.netChangePct;
  const naivePct = 100 + data.naiveSumPct;

  const maxPct = Math.max(120, pct1, pctFinal, naivePct, 100) * 1.12;

  const chartLeft = 64;
  const chartRight = 468;
  const chartTop = 62;
  const chartBottom = 264;
  const chartH = chartBottom - chartTop;

  const yOfPct = (pct: number) => {
    const safe = Math.max(0, pct);
    return chartBottom - (safe / maxPct) * chartH;
  };

  const showStep1 = activeStep >= 1 || totalSteps <= 1;
  const showStep2 = activeStep >= 2 || totalSteps <= 2;

  const colW = 86;
  const colPositions = [92, 224, 356];

  const yBase = yOfPct(100);
  const yAfter1 = yOfPct(pct1);
  const yFinal = yOfPct(pctFinal);
  const yNaive = yOfPct(naivePct);

  const netColor = data.netChangePct > 0 ? COLORS.emerald : data.netChangePct < 0 ? COLORS.rose : COLORS.slate;
  const netSoft = data.netChangePct > 0 ? COLORS.emeraldSoft : data.netChangePct < 0 ? COLORS.roseSoft : COLORS.bgElevated;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Porcentajes sucesivos para ${problemText ?? `${formatSigned(data.change1Pct)}% y ${formatSigned(data.change2Pct)}%`}: cambio real ${formatSigned(data.netChangePct, 2)}% frente a suma ingenua ${formatSigned(data.naiveSumPct, 2)}%`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Cascada de porcentajes compuestos vs. suma ingenua
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={netColor} fontSize="13" fontWeight="800" className="font-mono-num">
          Real: {formatSigned(data.netChangePct, 2)}%
        </text>

        {/* Eje y líneas guía suaves */}
        <line x1={chartLeft} y1={chartBottom} x2={chartRight} y2={chartBottom} stroke={COLORS.borderStrong} strokeWidth="1.5" />
        <line x1={chartLeft} y1={yBase} x2={chartRight} y2={yBase} stroke={COLORS.borderSubtle} strokeWidth="1" strokeDasharray="3 4" />
        <text x={chartLeft - 8} y={yBase + 4} textAnchor="end" fill={COLORS.textMuted} fontSize="10" fontWeight="700" className="font-mono-num">
          100%
        </text>
        <text x={chartLeft - 8} y={chartBottom + 4} textAnchor="end" fill={COLORS.textMuted} fontSize="10" className="font-mono-num">
          0%
        </text>

        {/* Línea horizontal punteada comparando con la "suma ingenua" */}
        {showStep2 && (
          <g>
            <line
              x1={chartLeft}
              y1={yNaive}
              x2={chartRight + 10}
              y2={yNaive}
              stroke={COLORS.amber}
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <rect
              x={chartRight - 146}
              y={Math.max(chartTop - 22, yNaive - 23)}
              width={150}
              height={19}
              rx="9.5"
              fill={COLORS.bgSurfaceStrong}
              stroke={COLORS.amber}
              strokeWidth="1.2"
            />
            <text
              x={chartRight - 71}
              y={Math.max(chartTop - 9, yNaive - 10)}
              textAnchor="middle"
              fill={COLORS.amber}
              fontSize="9.6"
              fontWeight="800"
              className="font-mono-num"
            >
              Ingenua: {formatNum(naivePct, 1)}% ({formatSigned(data.naiveSumPct, 1)}%)
            </text>
          </g>
        )}

        {/* Columna 1: Base 100% */}
        <g>
          <rect
            x={colPositions[0]}
            y={yBase}
            width={colW}
            height={Math.max(4, chartBottom - yBase)}
            rx="12"
            fill={COLORS.cyanSoft}
            stroke={COLORS.cyan}
            strokeWidth="2"
          />
          <text x={colPositions[0] + colW / 2} y={yBase - 8} textAnchor="middle" fill={COLORS.cyan} fontSize="12.5" fontWeight="800" className="font-mono-num">
            {formatNum(data.baseValue, 2)}
          </text>
          <text x={colPositions[0] + colW / 2} y={chartBottom + 18} textAnchor="middle" fill={COLORS.textPrimary} fontSize="11.5" fontWeight="700">
            Base
          </text>
          <text x={colPositions[0] + colW / 2} y={chartBottom + 32} textAnchor="middle" fill={COLORS.textMuted} fontSize="10" className="font-mono-num">
            100%
          </text>
        </g>

        {/* Conector 1 -> 2 */}
        <g style={{ opacity: showStep1 ? 1 : 0.2, transition: 'opacity 300ms ease' }}>
          <line
            x1={colPositions[0] + colW}
            y1={yBase}
            x2={colPositions[1]}
            y2={yBase}
            stroke={COLORS.borderStrong}
            strokeWidth="1.4"
            strokeDasharray="3 3"
          />
          <text
            x={(colPositions[0] + colW + colPositions[1]) / 2}
            y={Math.min(yBase, yAfter1) - 10}
            textAnchor="middle"
            fill={data.change1Pct >= 0 ? COLORS.emerald : COLORS.rose}
            fontSize="11"
            fontWeight="800"
            className="font-mono-num"
          >
            {formatSigned(data.change1Pct, 1)}%
          </text>
        </g>

        {/* Columna 2: Tras cambio 1 */}
        <g style={{ opacity: showStep1 ? 1 : 0.24, transition: 'opacity 320ms ease' }} className={activeStep === 1 ? 'anim-slide' : undefined}>
          <rect
            x={colPositions[1]}
            y={yAfter1}
            width={colW}
            height={Math.max(4, chartBottom - yAfter1)}
            rx="12"
            fill={COLORS.violetSoft}
            stroke={COLORS.violet}
            strokeWidth="2"
          />
          <text x={colPositions[1] + colW / 2} y={yAfter1 - 8} textAnchor="middle" fill={COLORS.violet} fontSize="12.5" fontWeight="800" className="font-mono-num">
            {formatNum(data.afterFirst, 2)}
          </text>
          <text x={colPositions[1] + colW / 2} y={chartBottom + 18} textAnchor="middle" fill={COLORS.textPrimary} fontSize="11.5" fontWeight="700">
            Paso 1
          </text>
          <text x={colPositions[1] + colW / 2} y={chartBottom + 32} textAnchor="middle" fill={COLORS.textMuted} fontSize="10" className="font-mono-num">
            {formatNum(pct1, 1)}%
          </text>
        </g>

        {/* Conector 2 -> 3 */}
        <g style={{ opacity: showStep2 ? 1 : 0.2, transition: 'opacity 300ms ease' }}>
          <line
            x1={colPositions[1] + colW}
            y1={yAfter1}
            x2={colPositions[2]}
            y2={yAfter1}
            stroke={COLORS.borderStrong}
            strokeWidth="1.4"
            strokeDasharray="3 3"
          />
          <text
            x={(colPositions[1] + colW + colPositions[2]) / 2}
            y={Math.min(yAfter1, yFinal) - 10}
            textAnchor="middle"
            fill={data.change2Pct >= 0 ? COLORS.emerald : COLORS.rose}
            fontSize="11"
            fontWeight="800"
            className="font-mono-num"
          >
            {formatSigned(data.change2Pct, 1)}%
          </text>
        </g>

        {/* Columna 3: Final */}
        <g style={{ opacity: showStep2 ? 1 : 0.24, transition: 'opacity 320ms ease' }} className={activeStep >= 2 ? 'anim-pop' : undefined}>
          <rect
            x={colPositions[2]}
            y={yFinal}
            width={colW}
            height={Math.max(4, chartBottom - yFinal)}
            rx="12"
            fill={netSoft}
            stroke={netColor}
            strokeWidth="2.2"
          />
          <text x={colPositions[2] + colW / 2} y={yFinal - 8} textAnchor="middle" fill={netColor} fontSize="12.5" fontWeight="800" className="font-mono-num">
            {formatNum(data.finalValue, 2)}
          </text>
          <text x={colPositions[2] + colW / 2} y={chartBottom + 18} textAnchor="middle" fill={COLORS.textPrimary} fontSize="11.5" fontWeight="700">
            Final
          </text>
          <text x={colPositions[2] + colW / 2} y={chartBottom + 32} textAnchor="middle" fill={netColor} fontSize="10" fontWeight="700" className="font-mono-num">
            {formatNum(pctFinal, 1)}%
          </text>
        </g>

        {/* Panel derecho: trampa intuitiva + tarjeta % inverso */}
        <g transform="translate(492, 62)">
          <rect width={196} height={224} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />
          <text x={16} y={24} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            ANÁLISIS COMPARATIVO
          </text>

          {/* Tarjeta cambio real */}
          <rect x={14} y={36} width={168} height={46} rx="10" fill={netSoft} stroke={netColor} strokeWidth="1.4" />
          <text x={24} y={53} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            CAMBIO REAL NETO
          </text>
          <text x={172} y={72} textAnchor="end" fill={netColor} fontSize="16" fontWeight="800" className="font-mono-num">
            {formatSigned(data.netChangePct, 2)}%
          </text>

          {/* Tarjeta suma ingenua */}
          <rect x={14} y={90} width={168} height={44} rx="10" fill={COLORS.amberSoft} stroke={COLORS.amber} strokeWidth="1.3" />
          <text x={24} y={107} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            SUMA INGENUA
          </text>
          <text x={172} y={125} textAnchor="end" fill={COLORS.amber} fontSize="15" fontWeight="800" className="font-mono-num">
            {formatSigned(data.naiveSumPct, 2)}%
          </text>

          {/* Tarjeta % inverso para recuperar el valor inicial */}
          <rect x={14} y={144} width={168} height={66} rx="12" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.6" />
          <text x={24} y={163} fill={COLORS.cyan} fontSize="9.5" fontWeight="800">
            % INVERSO P/ VOLVER
          </text>
          <text x={98} y={187} textAnchor="middle" fill={COLORS.textPrimary} fontSize="19" fontWeight="800" className="font-mono-num">
            {Number.isFinite(data.inverseRecoveryPct) && base > 0
              ? `${formatSigned(data.inverseRecoveryPct, 2)}%`
              : '—'}
          </text>
          <text x={98} y={202} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.2" fontWeight="600">
            desde {formatNum(data.finalValue, 1)} a {formatNum(data.baseValue, 1)}
          </text>
        </g>

        {/* Nota compacta inferior */}
        <text x={36} y={326} fill={COLORS.textMuted} fontSize="11" fontWeight="600">
          Producto de factores: (1 {data.change1Pct >= 0 ? '+' : '−'} {formatNum(Math.abs(data.change1Pct) / 100, 3)}) × (1 {data.change2Pct >= 0 ? '+' : '−'} {formatNum(Math.abs(data.change2Pct) / 100, 3)}) = {formatNum(pctFinal / 100, 4)}
        </text>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Base 100% ({formatNum(data.baseValue, 1)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-violet)] bg-[var(--accent-violet-soft)]" />
          Tras cambio 1
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--accent-emerald)]" />
          Valor final real
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[var(--accent-amber)]" />
          Suma ingenua ({formatSigned(data.naiveSumPct, 1)}%)
        </span>
      </div>
    </div>
  );
};
