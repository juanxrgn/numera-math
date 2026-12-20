import React, { useId } from 'react';
import type { IntegralRiemannData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  clamp,
  formatNum,
  sanitizeSvgId,
  type VisualizerCommonProps,
} from './vizHelpers';

export const IntegralRiemannViz: React.FC<VisualizerCommonProps<IntegralRiemannData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const uid = sanitizeSvgId(useId());
  const W = 720;
  const H = 352;

  const showRects = activeStep >= 1 || totalSteps <= 1;
  const showCompare = activeStep >= 2 || totalSteps <= 2;

  const xStart = data.xStart;
  const xEnd = data.xEnd > xStart ? data.xEnd : xStart + 1;
  const xPad = Math.max(0.4, (xEnd - xStart) * 0.16);
  const xMin = Math.min(0, xStart - xPad);
  const xMax = xEnd + xPad;

  const f = (x: number) => data.coeffA * x * x + data.coeffB * x;

  const curvePts: Array<{ x: number; y: number }> = [];
  const curveSteps = 60;
  for (let i = 0; i <= curveSteps; i++) {
    const x = xMin + ((xMax - xMin) * i) / curveSteps;
    curvePts.push({ x, y: f(x) });
  }

  const rectHeights = (data.rects || []).map((r) => r.h);
  const allYs = [0, ...curvePts.map((p) => p.y), ...rectHeights];
  let yMin = Math.min(...allYs);
  let yMax = Math.max(...allYs);
  const ySpan = Math.max(2, yMax - yMin);
  yMin = yMin < 0 ? yMin - ySpan * 0.12 : -ySpan * 0.08;
  yMax = yMax + ySpan * 0.14;

  const pLeft = 48;
  const pRight = 462;
  const pTop = 52;
  const pBottom = 314;
  const pW = pRight - pLeft;
  const pH = pBottom - pTop;

  const toX = (x: number) => pLeft + ((x - xMin) / (xMax - xMin)) * pW;
  const toY = (y: number) => pBottom - ((y - yMin) / (yMax - yMin)) * pH;

  const axisX = clamp(toX(0), pLeft, pRight);
  const axisY = clamp(toY(0), pTop, pBottom);

  const curvePath = curvePts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.x).toFixed(2)} ${toY(p.y).toFixed(2)}`)
    .join(' ');

  // Área exacta sombreada bajo la curva entre xStart y xEnd
  let exactAreaPath = `M ${toX(xStart).toFixed(2)} ${axisY.toFixed(2)}`;
  const areaSteps = 44;
  for (let i = 0; i <= areaSteps; i++) {
    const x = xStart + ((xEnd - xStart) * i) / areaSteps;
    exactAreaPath += ` L ${toX(x).toFixed(2)} ${toY(f(x)).toFixed(2)}`;
  }
  exactAreaPath += ` L ${toX(xEnd).toFixed(2)} ${axisY.toFixed(2)} Z`;

  const errorAbs = Math.abs(data.riemannSum - data.exactArea);
  const errorPct = Math.abs(data.exactArea) > 1e-6 ? (errorAbs / Math.abs(data.exactArea)) * 100 : 0;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Integral definida y suma de Riemann para ${problemText ?? `de ${formatNum(xStart)} a ${formatNum(xEnd)}`}: Riemann ${formatNum(data.riemannSum, 2)} vs exacta ${formatNum(data.exactArea, 2)}`}
      >
        <defs>
          <clipPath id={`int-clip-${uid}`}>
            <rect x={pLeft} y={pTop} width={pW} height={pH} rx="12" />
          </clipPath>
        </defs>

        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Integral definida como suma de {data.slices} rectángulos de Riemann
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13.5" fontWeight="800" className="font-mono-num">
          {showCompare ? `∫ = ${formatNum(data.exactArea, 2)}` : `[${formatNum(xStart)}, ${formatNum(xEnd)}] · N=${data.slices}`}
        </text>

        {/* Plano cartesiano */}
        <rect x={pLeft} y={pTop} width={pW} height={pH} rx="12" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

        {/* Rejilla sutil */}
        <g clipPath={`url(#int-clip-${uid})`} opacity="0.45">
          {Array.from({ length: 7 }).map((_, i) => {
            const gx = pLeft + (pW * i) / 6;
            const gy = pTop + (pH * i) / 6;
            return (
              <g key={`ig-${i}`}>
                <line x1={gx} y1={pTop} x2={gx} y2={pBottom} stroke={COLORS.borderSubtle} strokeWidth="1" />
                <line x1={pLeft} y1={gy} x2={pRight} y2={gy} stroke={COLORS.borderSubtle} strokeWidth="1" />
              </g>
            );
          })}
        </g>

        {/* Ejes */}
        <g clipPath={`url(#int-clip-${uid})`}>
          <line x1={pLeft} y1={axisY} x2={pRight} y2={axisY} stroke={COLORS.borderStrong} strokeWidth="1.6" />
          <line x1={axisX} y1={pTop} x2={axisX} y2={pBottom} stroke={COLORS.borderStrong} strokeWidth="1.6" />

          {/* Área exacta sombreada */}
          <path d={exactAreaPath} fill={COLORS.emeraldSoft} opacity={showCompare ? 0.85 : 0.45} />

          {/* Rectángulos de Riemann */}
          {showRects &&
            (data.rects || []).map((r, idx) => {
              const rx = toX(r.x);
              const rw = Math.max(1.5, toX(r.x + r.w) - rx);
              const topY = toY(Math.max(0, r.h));
              const botY = toY(Math.min(0, r.h));
              const rh = Math.max(0, botY - topY);
              return (
                <rect
                  key={`rr-${idx}`}
                  x={rx}
                  y={topY}
                  width={rw}
                  height={rh}
                  fill={r.h >= 0 ? COLORS.cyanSoft : COLORS.roseSoft}
                  stroke={r.h >= 0 ? COLORS.cyan : COLORS.rose}
                  strokeWidth={data.slices > 18 ? 0.7 : 1.2}
                />
              );
            })}

          {/* Curva f(x) encima */}
          <path d={curvePath} fill="none" stroke={COLORS.emerald} strokeWidth="2.8" strokeLinecap="round" className="anim-draw" />

          {/* Límites verticales xStart y xEnd */}
          <line x1={toX(xStart)} y1={pTop} x2={toX(xStart)} y2={pBottom} stroke={COLORS.amber} strokeWidth="1.3" strokeDasharray="4 4" opacity="0.7" />
          <line x1={toX(xEnd)} y1={pTop} x2={toX(xEnd)} y2={pBottom} stroke={COLORS.amber} strokeWidth="1.3" strokeDasharray="4 4" opacity="0.7" />
        </g>

        {/* Etiquetas de límites limpiamente debajo del eje X */}
        <text x={toX(xStart)} y={axisY + 18} textAnchor="middle" fill={COLORS.amber} fontSize="10.5" fontWeight="800" className="font-mono-num">
          a={formatNum(xStart, 1)}
        </text>
        <text x={toX(xEnd)} y={axisY + 18} textAnchor="middle" fill={COLORS.amber} fontSize="10.5" fontWeight="800" className="font-mono-num">
          b={formatNum(xEnd, 1)}
        </text>

        {/* Panel derecho comparando Suma de Riemann vs Área exacta y error % */}
        <g transform="translate(480, 52)">
          <rect width={204} height={262} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

          <text x={18} y={24} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            APROXIMACIÓN VS EXACTA
          </text>

          {/* Suma de Riemann */}
          <g style={{ opacity: showRects ? 1 : 0.35, transition: 'opacity 300ms ease' }}>
            <rect x={16} y={36} width={172} height={60} rx="12" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.5" />
            <text x={28} y={55} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              SUMA DE RIEMANN ({data.slices} rect.)
            </text>
            <text x={28} y={82} fill={COLORS.cyan} fontSize="20" fontWeight="800" className="font-mono-num">
              {formatNum(data.riemannSum, 2)}
            </text>
          </g>

          {/* Área exacta */}
          <g style={{ opacity: showCompare ? 1 : 0.35, transition: 'opacity 320ms ease' }}>
            <rect x={16} y={108} width={172} height={60} rx="12" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.7" />
            <text x={28} y={127} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              ÁREA EXACTA ∫ f(x) dx
            </text>
            <text x={28} y={154} fill={COLORS.emerald} fontSize="20" fontWeight="800" className="font-mono-num">
              {formatNum(data.exactArea, 2)}
            </text>
          </g>

          {/* Error % */}
          <g style={{ opacity: showCompare ? 1 : 0.35, transition: 'opacity 320ms ease' }}>
            <rect x={16} y={180} width={172} height={66} rx="12" fill={COLORS.bgSurfaceStrong} stroke={errorPct < 5 ? COLORS.emerald : COLORS.amber} strokeWidth="1.4" />
            <text x={28} y={200} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              ERROR RELATIVO
            </text>
            <text x={28} y={228} fill={errorPct < 5 ? COLORS.emerald : COLORS.amber} fontSize="19" fontWeight="800" className="font-mono-num">
              {formatNum(errorPct, 2)}%
            </text>
            <text x={176} y={227} textAnchor="end" fill={COLORS.textMuted} fontSize="10" fontWeight="600" className="font-mono-num">
              Δ {formatNum(errorAbs, 2)}
            </text>
          </g>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Rectángulos de Riemann (N = {data.slices})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Área exacta ∫ ({formatNum(data.exactArea, 2)})
        </span>
      </div>
    </div>
  );
};
