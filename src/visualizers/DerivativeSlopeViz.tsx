import React, { useId } from 'react';
import type { DerivativeSlopeData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  clamp,
  formatNum,
  formatSigned,
  sanitizeSvgId,
  type VisualizerCommonProps,
} from './vizHelpers';

export const DerivativeSlopeViz: React.FC<VisualizerCommonProps<DerivativeSlopeData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const uid = sanitizeSvgId(useId());
  const W = 720;
  const H = 352;

  const showPoint = activeStep >= 0;
  const showTangent = activeStep >= 1 || totalSteps <= 1;
  const showTriangle = activeStep >= 2 || totalSteps <= 2;

  const f = (x: number) => data.coeffA * x * x + data.coeffB * x + data.coeffC;
  const tangentY = (x: number) => data.y0 + data.slope * (x - data.x0);

  // Construimos puntos suaves para f(x)
  const sampleXs = data.samplePoints && data.samplePoints.length >= 2
    ? data.samplePoints.map((p) => p.x)
    : [];
  const xMinRaw = sampleXs.length ? Math.min(...sampleXs, data.x0 - 2) : data.x0 - 4;
  const xMaxRaw = sampleXs.length ? Math.max(...sampleXs, data.x0 + 2) : data.x0 + 4;
  const xMin = Math.min(xMinRaw, -1);
  const xMax = Math.max(xMaxRaw, 1);

  const samples: Array<{ x: number; y: number }> = [];
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    samples.push({ x, y: f(x) });
  }

  const allYs = [...samples.map((p) => p.y), data.y0, tangentY(data.x0 + 1), 0];
  let yMin = Math.min(...allYs);
  let yMax = Math.max(...allYs);
  const ySpan = Math.max(2, yMax - yMin);
  yMin -= ySpan * 0.14;
  yMax += ySpan * 0.14;

  // Área del plano cartesiano
  const pLeft = 48;
  const pRight = 456;
  const pTop = 52;
  const pBottom = 314;
  const pW = pRight - pLeft;
  const pH = pBottom - pTop;

  const toX = (x: number) => pLeft + ((x - xMin) / (xMax - xMin)) * pW;
  const toY = (y: number) => pBottom - ((y - yMin) / (yMax - yMin)) * pH;

  const axisX = clamp(toX(0), pLeft, pRight);
  const axisY = clamp(toY(0), pTop, pBottom);

  const curvePath = samples
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.x).toFixed(2)} ${toY(p.y).toFixed(2)}`)
    .join(' ');

  // Segmento tangente recortado al plano
  const tanHalfSpan = Math.max(1.8, (xMax - xMin) * 0.34);
  const tx1 = clamp(data.x0 - tanHalfSpan, xMin, xMax);
  const tx2 = clamp(data.x0 + tanHalfSpan, xMin, xMax);

  const p0x = toX(data.x0);
  const p0y = toY(data.y0);

  // Triángulo Δx = 1, Δy = f'(x₀) (si x0+1 sale del gráfico, va hacia -1 con Δx = -1)
  const dx = data.x0 + 1 <= xMax - 0.1 ? 1 : -1;
  const dy = data.slope * dx;
  const p1x = toX(data.x0 + dx);
  const p1y = p0y;
  const p2x = p1x;
  const p2y = clamp(toY(data.y0 + dy), pTop + 4, pBottom - 4);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Derivada como pendiente tangente de ${problemText ?? data.formulaFx} en x0 = ${formatNum(data.x0)}: f'(x0) = ${formatNum(data.slope, 2)}`}
      >
        {/* Clip del plano cartesiano */}
        <defs>
          <clipPath id={`deriv-plot-clip-${uid}`}>
            <rect x={pLeft} y={pTop} width={pW} height={pH} rx="12" />
          </clipPath>
        </defs>

        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Derivada como pendiente de la recta tangente
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.amber} fontSize="13.5" fontWeight="800" className="font-mono-num">
          {showTangent ? `f′(${formatNum(data.x0, 2)}) = ${formatSigned(data.slope, 2)}` : data.formulaFx}
        </text>

        {/* Fondo del plano cartesiano */}
        <rect x={pLeft} y={pTop} width={pW} height={pH} rx="12" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

        {/* Rejilla sutil */}
        <g clipPath={`url(#deriv-plot-clip-${uid})`} opacity="0.45">
          {Array.from({ length: 7 }).map((_, i) => {
            const gx = pLeft + (pW * i) / 6;
            const gy = pTop + (pH * i) / 6;
            return (
              <g key={`dg-${i}`}>
                <line x1={gx} y1={pTop} x2={gx} y2={pBottom} stroke={COLORS.borderSubtle} strokeWidth="1" />
                <line x1={pLeft} y1={gy} x2={pRight} y2={gy} stroke={COLORS.borderSubtle} strokeWidth="1" />
              </g>
            );
          })}
        </g>

        {/* Ejes cartesianos */}
        <g clipPath={`url(#deriv-plot-clip-${uid})`}>
          <line x1={pLeft} y1={axisY} x2={pRight} y2={axisY} stroke={COLORS.borderStrong} strokeWidth="1.6" />
          <line x1={axisX} y1={pTop} x2={axisX} y2={pBottom} stroke={COLORS.borderStrong} strokeWidth="1.6" />
        </g>
        <text x={pRight - 10} y={axisY - 6} textAnchor="end" fill={COLORS.textMuted} fontSize="10" fontWeight="700">
          x
        </text>
        <text x={axisX + 7} y={pTop + 14} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
          y
        </text>

        {/* Parábola f(x) */}
        <g clipPath={`url(#deriv-plot-clip-${uid})`}>
          <path d={curvePath} fill="none" stroke={COLORS.cyan} strokeWidth="2.8" strokeLinecap="round" className="anim-draw" />

          {/* Recta tangente */}
          {showTangent && (
            <line
              x1={toX(tx1)}
              y1={toY(tangentY(tx1))}
              x2={toX(tx2)}
              y2={toY(tangentY(tx2))}
              stroke={COLORS.amber}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          )}

          {/* Triángulo Δx = 1, Δy = f'(x₀) */}
          {showTriangle && Math.abs(p1x - p0x) > 10 && (
            <g>
              <polygon
                points={`${p0x},${p0y} ${p1x},${p1y} ${p2x},${p2y}`}
                fill={COLORS.emeraldSoft}
                opacity="0.72"
              />
              <line x1={p0x} y1={p0y} x2={p1x} y2={p1y} stroke={COLORS.emerald} strokeWidth="2" strokeDasharray="4 3" />
              <line x1={p1x} y1={p1y} x2={p2x} y2={p2y} stroke={COLORS.emerald} strokeWidth="2" />
              <text
                x={(p0x + p1x) / 2}
                y={p0y + (data.slope >= 0 ? 14 : -6)}
                textAnchor="middle"
                fill={COLORS.emerald}
                fontSize="10"
                fontWeight="800"
                className="font-mono-num"
              >
                Δx = {dx > 0 ? '1' : '−1'}
              </text>
              <text
                x={p1x + (dx > 0 ? 6 : -6)}
                y={(p1y + p2y) / 2 + 4}
                textAnchor={dx > 0 ? 'start' : 'end'}
                fill={COLORS.emerald}
                fontSize="10"
                fontWeight="800"
                className="font-mono-num"
              >
                Δy = {formatNum(dy, 2)}
              </text>
            </g>
          )}
        </g>

        {/* Punto (x₀, y₀) */}
        {showPoint && (
          <g>
            <circle cx={p0x} cy={p0y} r="7" fill={COLORS.bgSurfaceStrong} stroke={COLORS.amber} strokeWidth="2.8" />
            <text
              x={clamp(p0x, pLeft + 46, pRight - 46)}
              y={p0y < pTop + 26 ? p0y + 20 : p0y - 13}
              textAnchor="middle"
              fill={COLORS.textPrimary}
              fontSize="10.5"
              fontWeight="800"
              className="font-mono-num"
            >
              ({formatNum(data.x0, 2)}, {formatNum(data.y0, 2)})
            </text>
          </g>
        )}

        {/* Panel derecho con fórmulas y lectura de la pendiente */}
        <g transform="translate(476, 52)">
          <rect width={208} height={262} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

          <text x={18} y={24} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            FUNCIONES Y PENDIENTE
          </text>

          {/* f(x) */}
          <rect x={16} y={36} width={176} height={48} rx="11" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.4" />
          <text x={28} y={53} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            FUNCIÓN f(x)
          </text>
          <text x={28} y={73} fill={COLORS.cyan} fontSize="13.5" fontWeight="800" className="font-mono-num">
            {data.formulaFx}
          </text>

          {/* f'(x) */}
          <g style={{ opacity: showTangent ? 1 : 0.34, transition: 'opacity 300ms ease' }}>
            <rect x={16} y={94} width={176} height={48} rx="11" fill={COLORS.amberSoft} stroke={COLORS.amber} strokeWidth="1.4" />
            <text x={28} y={111} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              DERIVADA f′(x)
            </text>
            <text x={28} y={131} fill={COLORS.amber} fontSize="13.5" fontWeight="800" className="font-mono-num">
              {data.formulaDeriv}
            </text>
          </g>

          {/* Evaluada en x0 */}
          <g style={{ opacity: showTriangle ? 1 : 0.36, transition: 'opacity 300ms ease' }}>
            <rect x={16} y={154} width={176} height={92} rx="13" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.7" />
            <text x={104} y={176} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              EN x₀ = {formatNum(data.x0, 2)}
            </text>
            <text x={104} y={208} textAnchor="middle" fill={COLORS.emerald} fontSize="24" fontWeight="800" className="font-mono-num">
              m = {formatSigned(data.slope, 2)}
            </text>
            <text x={104} y={232} textAnchor="middle" fill={COLORS.textSecondary} fontSize="10.5" fontWeight="700">
              {Math.abs(data.slope) < 1e-6
                ? 'Tangente horizontal (vértice)'
                : data.slope > 0
                  ? 'La curva sube en este punto'
                  : 'La curva baja en este punto'}
            </text>
          </g>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-cyan)]" />
          Curva {data.formulaFx}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-amber)]" />
          Recta tangente (pendiente {formatSigned(data.slope, 2)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Triángulo unitario Δx = 1, Δy = f′(x₀)
        </span>
      </div>
    </div>
  );
};
