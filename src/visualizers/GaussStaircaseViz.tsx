import React from 'react';
import type { GaussStaircaseData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  type VisualizerCommonProps,
} from './vizHelpers';

export const GaussStaircaseViz: React.FC<VisualizerCommonProps<GaussStaircaseData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 338;

  const showInverted = activeStep >= 1 || totalSteps <= 1;
  const showDiv2 = activeStep >= Math.max(totalSteps - 1, 2) || totalSteps <= 2;

  // Si hay muchos términos, mostramos los primeros 4, elipsis visual y últimos 4 (máx 10 columnas)
  const rawTerms = data.terms.length > 0 ? data.terms : [data.firstTerm, data.lastTerm];
  const isCompressed = rawTerms.length > 10;
  const displayTerms: Array<{ value: number; revValue: number; isGap?: boolean }> = isCompressed
    ? [
        ...rawTerms.slice(0, 4).map((v, i) => ({ value: v, revValue: rawTerms[rawTerms.length - 1 - i] })),
        { value: 0, revValue: 0, isGap: true },
        ...rawTerms.slice(rawTerms.length - 4).map((v, i) => {
          const origIdx = rawTerms.length - 4 + i;
          return { value: v, revValue: rawTerms[rawTerms.length - 1 - origIdx] };
        }),
      ]
    : rawTerms.map((v, i) => ({ value: v, revValue: rawTerms[rawTerms.length - 1 - i] }));

  const nCols = displayTerms.length;
  const chartX = 56;
  const chartW = 398;
  const chartTop = 74;
  const chartH = 186;
  const gap = nCols >= 8 ? 5 : 7;
  const barW = (chartW - gap * (nCols - 1)) / nCols;

  const maxPair = Math.max(data.pairSum, Math.abs(data.firstTerm) + Math.abs(data.lastTerm), 1);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Escalera de Gauss para ${problemText ?? `suma de ${data.numTerms} términos`}: área ${data.numTerms} × ${formatNum(data.pairSum)} entre 2 igual a ${formatNum(data.total)}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Escalera de Gauss: rectángulo doble dividido entre 2
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13.5" fontWeight="800" className="font-mono-num">
          S = {formatNum(data.total)}
        </text>

        {/* Marco exterior del rectángulo n × (a₁ + aₙ) */}
        <rect
          x={chartX - 6}
          y={chartTop - 6}
          width={chartW + 12}
          height={chartH + 12}
          rx="12"
          fill={COLORS.bgElevated}
          stroke={showInverted ? COLORS.violet : COLORS.borderSubtle}
          strokeWidth={showInverted ? 1.8 : 1.1}
          strokeDasharray={showInverted ? undefined : '4 4'}
        />

        {/* Altura etiquetada: a₁ + aₙ */}
        <text
          x={chartX - 14}
          y={chartTop + chartH / 2 + 4}
          textAnchor="end"
          fill={COLORS.violet}
          fontSize="11.5"
          fontWeight="800"
          className="font-mono-num"
        >
          {formatNum(data.pairSum)}
        </text>
        <text
          x={chartX + chartW / 2}
          y={chartTop - 16}
          textAnchor="middle"
          fill={COLORS.textSecondary}
          fontSize="11.5"
          fontWeight="700"
          className="font-mono-num"
        >
          n = {data.numTerms} términos · cada columna suma {formatNum(data.firstTerm)} + {formatNum(data.lastTerm)} = {formatNum(data.pairSum)}
        </text>

        {/* Columnas de la escalera + copia invertida */}
        {displayTerms.map((item, idx) => {
          const x = chartX + idx * (barW + gap);
          if (item.isGap) {
            return (
              <text
                key={`gap-${idx}`}
                x={x + barW / 2}
                y={chartTop + chartH / 2 + 6}
                textAnchor="middle"
                fill={COLORS.textMuted}
                fontSize="18"
                fontWeight="800"
              >
                ···
              </text>
            );
          }

          const ratio = Math.max(0.08, Math.min(0.92, Math.abs(item.value) / maxPair));
          const botH = ratio * (chartH - 4);
          const topH = (chartH - 4) - botH;
          const botY = chartTop + chartH - botH;
          const topY = chartTop + 2;

          return (
            <g key={`bar-${idx}`}>
              {/* Escalera original (abajo, cyan) */}
              <rect
                x={x}
                y={botY}
                width={barW}
                height={botH}
                rx="6"
                fill={COLORS.cyanSoft}
                stroke={COLORS.cyan}
                strokeWidth="1.6"
              />
              {barW >= 26 && (
                <text
                  x={x + barW / 2}
                  y={botY + Math.min(botH / 2 + 4, botH - 6)}
                  textAnchor="middle"
                  fill={COLORS.textPrimary}
                  fontSize={barW < 34 ? 9.5 : 11}
                  fontWeight="700"
                  className="font-mono-num"
                >
                  {formatNum(item.value)}
                </text>
              )}

              {/* Copia invertida que encaja arriba (violet/amber translúcido) */}
              <g
                style={{
                  opacity: showInverted ? 1 : 0,
                  transform: showInverted ? 'translateY(0px)' : 'translateY(-14px)',
                  transition: 'opacity 380ms ease, transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <rect
                  x={x}
                  y={topY}
                  width={barW}
                  height={Math.max(10, topH)}
                  rx="6"
                  fill={COLORS.violetSoft}
                  stroke={COLORS.violet}
                  strokeWidth="1.4"
                  strokeDasharray="3 2"
                />
                {barW >= 26 && topH >= 18 && (
                  <text
                    x={x + barW / 2}
                    y={topY + topH / 2 + 4}
                    textAnchor="middle"
                    fill={COLORS.violet}
                    fontSize={barW < 34 ? 9.5 : 10.5}
                    fontWeight="700"
                    className="font-mono-num"
                  >
                    {formatNum(item.revValue)}
                  </text>
                )}
              </g>
            </g>
          );
        })}

        {/* Nota de eje inferior */}
        <text
          x={chartX + chartW / 2}
          y={chartTop + chartH + 26}
          textAnchor="middle"
          fill={COLORS.textMuted}
          fontSize="11"
          fontWeight="600"
        >
          {isCompressed
            ? `Vista compacta de los extremos (${data.numTerms} términos, paso ${formatNum(data.step)})`
            : `${data.numTerms} términos en progresión aritmética (paso ${formatNum(data.step)})`}
        </text>

        {/* Panel derecho: fórmula geométrica de Gauss */}
        <g transform="translate(476, 68)">
          <rect width={208} height={224} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />
          <text x={16} y={24} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            FÓRMULA DE GAUSS
          </text>

          <rect x={14} y={36} width={180} height={42} rx="10" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.3" />
          <text x={24} y={52} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            SUMA DE EXTREMOS
          </text>
          <text x={184} y={69} textAnchor="end" fill={COLORS.cyan} fontSize="13.5" fontWeight="800" className="font-mono-num">
            {formatNum(data.firstTerm)} + {formatNum(data.lastTerm)} = {formatNum(data.pairSum)}
          </text>

          <g style={{ opacity: showInverted ? 1 : 0.3, transition: 'opacity 300ms ease' }}>
            <rect x={14} y={88} width={180} height={46} rx="10" fill={COLORS.violetSoft} stroke={COLORS.violet} strokeWidth="1.3" />
            <text x={24} y={104} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              ÁREA DEL RECTÁNGULO (2S)
            </text>
            <text x={184} y={123} textAnchor="end" fill={COLORS.violet} fontSize="14" fontWeight="800" className="font-mono-num">
              {data.numTerms} × {formatNum(data.pairSum)} = {formatNum(data.numTerms * data.pairSum)}
            </text>
          </g>

          <g style={{ opacity: showDiv2 ? 1 : 0.35, transition: 'opacity 320ms ease' }} className={showDiv2 ? 'anim-pop' : undefined}>
            <rect x={14} y={146} width={180} height={62} rx="12" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.8" />
            <text x={104} y={166} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              MITAD DEL RECTÁNGULO (÷ 2)
            </text>
            <text x={104} y={193} textAnchor="middle" fill={COLORS.emerald} fontSize="22" fontWeight="800" className="font-mono-num">
              {formatNum(data.total)}
            </text>
          </g>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Escalera original (S)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-[var(--accent-violet)] bg-[var(--accent-violet-soft)]" />
          Copia invertida (+S)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Total exacto ({formatNum(data.total)})
        </span>
      </div>
    </div>
  );
};
