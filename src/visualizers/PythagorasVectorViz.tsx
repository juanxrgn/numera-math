import React, { useId } from 'react';
import type { PythagorasVectorData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  clamp,
  formatNum,
  sanitizeSvgId,
  type VisualizerCommonProps,
} from './vizHelpers';

export const PythagorasVectorViz: React.FC<VisualizerCommonProps<PythagorasVectorData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const uid = sanitizeSvgId(useId());
  const W = 720;
  const H = 352;

  const showV = activeStep >= 1 || totalSteps <= 1;
  const showSum = activeStep >= 2 || totalSteps <= 2;

  const xs = [0, data.ux, data.vx, data.sumX];
  const ys = [0, data.uy, data.vy, data.sumY];
  const maxAbs = Math.max(
    3,
    Math.ceil(Math.max(...xs.map(Math.abs), ...ys.map(Math.abs)) + 1)
  );

  // Plano cartesiano cuadrado 1:1 para que los ángulos se vean reales
  const pSize = 266;
  const pLeft = 64;
  const pTop = 50;
  const ox = pLeft + pSize / 2;
  const oy = pTop + pSize / 2;
  const scale = (pSize * 0.44) / maxAbs;

  const toX = (x: number) => ox + x * scale;
  const toY = (y: number) => oy - y * scale;

  // Arco del ángulo θ entre u y v
  const angleU = Math.atan2(data.uy, data.ux);
  const angleV = Math.atan2(data.vy, data.vx);
  let deltaA = angleV - angleU;
  while (deltaA > Math.PI) deltaA -= Math.PI * 2;
  while (deltaA < -Math.PI) deltaA += Math.PI * 2;

  const arcR = 30;
  const canDrawArc = data.normU > 1e-6 && data.normV > 1e-6 && Math.abs(deltaA) > 0.04;
  const startX = ox + Math.cos(angleU) * arcR;
  const startY = oy - Math.sin(angleU) * arcR;
  const endX = ox + Math.cos(angleU + deltaA) * arcR;
  const endY = oy - Math.sin(angleU + deltaA) * arcR;
  const sweepFlag = deltaA > 0 ? 0 : 1;
  const midA = angleU + deltaA / 2;

  const gridStep = maxAbs <= 6 ? 1 : maxAbs <= 12 ? 2 : Math.ceil(maxAbs / 5);
  const gridTicks: number[] = [];
  for (let t = -maxAbs; t <= maxAbs; t += gridStep) {
    if (t !== 0) gridTicks.push(t);
  }

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Vectores 2D para ${problemText ?? `u=(${data.ux},${data.uy}), v=(${data.vx},${data.vy})`}: producto escalar ${formatNum(data.dotProduct, 2)}, ángulo ${formatNum(data.angleDeg, 1)} grados`}
      >
        <defs>
          <marker id={`pv-arr-u-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.cyan} />
          </marker>
          <marker id={`pv-arr-v-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.amber} />
          </marker>
          <marker id={`pv-arr-s-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.emerald} />
          </marker>
          <clipPath id={`pv-clip-${uid}`}>
            <rect x={pLeft} y={pTop} width={pSize} height={pSize} rx="14" />
          </clipPath>
        </defs>

        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Vectores en el plano 2D, suma y producto escalar
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13.5" fontWeight="800" className="font-mono-num">
          θ = {formatNum(data.angleDeg, 1)}° · u·v = {formatNum(data.dotProduct, 2)}
        </text>

        {/* Fondo del plano 2D */}
        <rect x={pLeft} y={pTop} width={pSize} height={pSize} rx="14" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

        {/* Rejilla sutil 1:1 */}
        <g clipPath={`url(#pv-clip-${uid})`}>
          {gridTicks.map((t) => (
            <g key={`vg-${t}`} opacity="0.5">
              <line x1={toX(t)} y1={pTop} x2={toX(t)} y2={pTop + pSize} stroke={COLORS.borderSubtle} strokeWidth="1" />
              <line x1={pLeft} y1={toY(t)} x2={pLeft + pSize} y2={toY(t)} stroke={COLORS.borderSubtle} strokeWidth="1" />
            </g>
          ))}

          {/* Ejes principales */}
          <line x1={pLeft} y1={oy} x2={pLeft + pSize} y2={oy} stroke={COLORS.borderStrong} strokeWidth="1.6" />
          <line x1={ox} y1={pTop} x2={ox} y2={pTop + pSize} stroke={COLORS.borderStrong} strokeWidth="1.6" />

          {/* Paralelogramo suma u + v */}
          {showSum && (
            <g>
              <polygon
                points={`${ox},${oy} ${toX(data.ux)},${toY(data.uy)} ${toX(data.sumX)},${toY(data.sumY)} ${toX(data.vx)},${toY(data.vy)}`}
                fill={COLORS.emeraldSoft}
                opacity="0.34"
              />
              <line
                x1={toX(data.ux)}
                y1={toY(data.uy)}
                x2={toX(data.sumX)}
                y2={toY(data.sumY)}
                stroke={COLORS.emerald}
                strokeWidth="1.5"
                strokeDasharray="4 4"
                opacity="0.8"
              />
              <line
                x1={toX(data.vx)}
                y1={toY(data.vy)}
                x2={toX(data.sumX)}
                y2={toY(data.sumY)}
                stroke={COLORS.emerald}
                strokeWidth="1.5"
                strokeDasharray="4 4"
                opacity="0.8"
              />
            </g>
          )}

          {/* Arco del ángulo θ */}
          {showV && canDrawArc && (
            <g>
              <path
                d={`M ${startX} ${startY} A ${arcR} ${arcR} 0 0 ${sweepFlag} ${endX} ${endY}`}
                fill="none"
                stroke={COLORS.violet}
                strokeWidth="2.2"
              />
              <text
                x={ox + Math.cos(midA) * (arcR + 14)}
                y={oy - Math.sin(midA) * (arcR + 14) + 3.5}
                textAnchor="middle"
                fill={COLORS.violet}
                fontSize="10"
                fontWeight="800"
                className="font-mono-num"
              >
                {formatNum(data.angleDeg, 0)}°
              </text>
            </g>
          )}

          {/* Vector u (cyan) */}
          <line
            x1={ox}
            y1={oy}
            x2={toX(data.ux)}
            y2={toY(data.uy)}
            stroke={COLORS.cyan}
            strokeWidth="3.2"
            strokeLinecap="round"
            markerEnd={`url(#pv-arr-u-${uid})`}
          />

          {/* Vector v (amber) */}
          {showV && (
            <line
              x1={ox}
              y1={oy}
              x2={toX(data.vx)}
              y2={toY(data.vy)}
              stroke={COLORS.amber}
              strokeWidth="3.2"
              strokeLinecap="round"
              markerEnd={`url(#pv-arr-v-${uid})`}
            />
          )}

          {/* Vector suma u + v (emerald) */}
          {showSum && (
            <line
              x1={ox}
              y1={oy}
              x2={toX(data.sumX)}
              y2={toY(data.sumY)}
              stroke={COLORS.emerald}
              strokeWidth="2.8"
              strokeDasharray="6 3"
              strokeLinecap="round"
              markerEnd={`url(#pv-arr-s-${uid})`}
            />
          )}

          <circle cx={ox} cy={oy} r="4.5" fill={COLORS.bgSurfaceStrong} stroke={COLORS.textPrimary} strokeWidth="2" />
        </g>

        {/* Etiquetas de los vectores */}
        <text
          x={clamp(toX(data.ux) + (data.ux >= 0 ? 10 : -10), pLeft + 18, pLeft + pSize - 18)}
          y={clamp(toY(data.uy) + (data.uy >= 0 ? -8 : 14), pTop + 16, pTop + pSize - 10)}
          textAnchor={data.ux >= 0 ? 'start' : 'end'}
          fill={COLORS.cyan}
          fontSize="12"
          fontWeight="800"
        >
          u
        </text>
        {showV && (
          <text
            x={clamp(toX(data.vx) + (data.vx >= 0 ? 10 : -10), pLeft + 18, pLeft + pSize - 18)}
            y={clamp(toY(data.vy) + (data.vy >= 0 ? -8 : 14), pTop + 16, pTop + pSize - 10)}
            textAnchor={data.vx >= 0 ? 'start' : 'end'}
            fill={COLORS.amber}
            fontSize="12"
            fontWeight="800"
          >
            v
          </text>
        )}
        {showSum && (
          <text
            x={clamp(toX(data.sumX), pLeft + 26, pLeft + pSize - 26)}
            y={clamp(toY(data.sumY) + (data.sumY >= 0 ? -10 : 16), pTop + 16, pTop + pSize - 8)}
            textAnchor="middle"
            fill={COLORS.emerald}
            fontSize="11"
            fontWeight="800"
          >
            u + v
          </text>
        )}

        {/* Panel derecho con ‖u‖, ‖v‖, u·v y θ */}
        <g transform="translate(362, 50)">
          <rect width={322} height={266} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

          <text x={20} y={26} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            MÉTRICAS VECTORIALES
          </text>

          {/* Tarjeta ‖u‖ */}
          <rect x={18} y={38} width={138} height={62} rx="12" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.5" />
          <text x={30} y={58} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            NORMA ‖u‖
          </text>
          <text x={30} y={81} fill={COLORS.cyan} fontSize="18" fontWeight="800" className="font-mono-num">
            {formatNum(data.normU, 2)}
          </text>
          <text x={146} y={91} textAnchor="end" fill={COLORS.textSecondary} fontSize="9.5" className="font-mono-num">
            ({formatNum(data.ux, 1)}, {formatNum(data.uy, 1)})
          </text>

          {/* Tarjeta ‖v‖ */}
          <rect x={166} y={38} width={138} height={62} rx="12" fill={COLORS.amberSoft} stroke={COLORS.amber} strokeWidth="1.5" />
          <text x={178} y={58} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            NORMA ‖v‖
          </text>
          <text x={178} y={81} fill={COLORS.amber} fontSize="18" fontWeight="800" className="font-mono-num">
            {formatNum(data.normV, 2)}
          </text>
          <text x={294} y={91} textAnchor="end" fill={COLORS.textSecondary} fontSize="9.5" className="font-mono-num">
            ({formatNum(data.vx, 1)}, {formatNum(data.vy, 1)})
          </text>

          {/* Tarjeta u·v */}
          <rect x={18} y={114} width={286} height={58} rx="12" fill={COLORS.bgSurfaceStrong} stroke={COLORS.emerald} strokeWidth="1.6" />
          <text x={30} y={134} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            PRODUCTO ESCALAR u · v = ux·vx + uy·vy
          </text>
          <text x={30} y={159} fill={COLORS.emerald} fontSize="20" fontWeight="800" className="font-mono-num">
            {formatNum(data.dotProduct, 2)}
          </text>
          <text x={292} y={156} textAnchor="end" fill={COLORS.textSecondary} fontSize="10.5" fontWeight="700">
            {Math.abs(data.dotProduct) < 1e-6
              ? 'Ortogonales (90°)'
              : data.dotProduct > 0
                ? 'Ángulo agudo'
                : 'Ángulo obtuso'}
          </text>

          {/* Tarjeta θ y u+v */}
          <rect x={18} y={186} width={138} height={62} rx="12" fill={COLORS.violetSoft} stroke={COLORS.violet} strokeWidth="1.4" />
          <text x={30} y={206} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            ÁNGULO θ
          </text>
          <text x={30} y={233} fill={COLORS.violet} fontSize="20" fontWeight="800" className="font-mono-num">
            {formatNum(data.angleDeg, 1)}°
          </text>

          <rect x={166} y={186} width={138} height={62} rx="12" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.4" />
          <text x={178} y={206} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            SUMA u + v
          </text>
          <text x={178} y={231} fill={COLORS.emerald} fontSize="16" fontWeight="800" className="font-mono-num">
            ({formatNum(data.sumX, 1)}, {formatNum(data.sumY, 1)})
          </text>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-cyan)]" />
          Vector u
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-amber)]" />
          Vector v
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Paralelogramo y suma u + v
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-violet)]" />
          Ángulo θ
        </span>
      </div>
    </div>
  );
};
