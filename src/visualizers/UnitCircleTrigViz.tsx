import React from 'react';
import type { UnitCircleTrigData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  clamp,
  formatNum,
  type VisualizerCommonProps,
} from './vizHelpers';

export const UnitCircleTrigViz: React.FC<VisualizerCommonProps<UnitCircleTrigData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 352;

  const showProjections = activeStep >= 1 || totalSteps <= 1;
  const showTan = activeStep >= 2 || totalSteps <= 2;

  const cx = 196;
  const cy = 186;
  const R = 112;

  const angleNorm = ((data.angleDeg % 360) + 360) % 360;
  const rad = (angleNorm * Math.PI) / 180;

  const px = cx + data.cosVal * R;
  const py = cy - data.sinVal * R;

  // Arco sombreado del ángulo θ desde el eje X positivo
  const arcR = 32;
  const largeArc = angleNorm > 180 ? 1 : 0;
  const arcEndX = cx + Math.cos(rad) * arcR;
  const arcEndY = cy - Math.sin(rad) * arcR;
  const sectorPath =
    angleNorm === 0
      ? ''
      : angleNorm >= 359.9
        ? `M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 1 0 ${cx - arcR} ${cy} A ${arcR} ${arcR} 0 1 0 ${cx + arcR} ${cy}`
        : `M ${cx} ${cy} L ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${arcEndX} ${arcEndY} Z`;

  // Segmento tangente en x = 1 (solo si tanVal es finito y razonable)
  const tanFinite = data.tanVal !== null && Number.isFinite(data.tanVal) && Math.abs(data.tanVal) <= 1.38;
  const tanX = cx + R;
  const tanEndY = tanFinite ? clamp(cy - (data.tanVal as number) * R, 52, H - 24) : cy;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Círculo unitario para ${problemText ?? `${formatNum(data.angleDeg, 1)} grados`}: cos = ${formatNum(data.cosVal, 3)}, sin = ${formatNum(data.sinVal, 3)}, cuadrante ${data.quadrant}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Círculo unitario: seno, coseno y tangente en vivo
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.cyan} fontSize="13.5" fontWeight="800" className="font-mono-num">
          {formatNum(data.angleDeg, 1)}° ({data.radiansText}) · Q{data.quadrant}
        </text>

        {/* Ejes coordenados */}
        <line x1={cx - R - 28} y1={cy} x2={cx + R + 32} y2={cy} stroke={COLORS.borderStrong} strokeWidth="1.6" />
        <line x1={cx} y1={cy - R - 28} x2={cx} y2={cy + R + 28} stroke={COLORS.borderStrong} strokeWidth="1.6" />
        <text x={cx + R + 36} y={cy + 4} fill={COLORS.textMuted} fontSize="10" fontWeight="700">1</text>
        <text x={cx - R - 34} y={cy + 4} textAnchor="end" fill={COLORS.textMuted} fontSize="10" fontWeight="700">−1</text>
        <text x={cx + 6} y={cy - R - 20} fill={COLORS.textMuted} fontSize="10" fontWeight="700">1</text>
        <text x={cx + 6} y={cy + R + 26} fill={COLORS.textMuted} fontSize="10" fontWeight="700">−1</text>

        {/* Círculo unitario */}
        <circle cx={cx} cy={cy} r={R} fill={COLORS.bgElevated} stroke={COLORS.borderStrong} strokeWidth="2.1" />

        {/* Sector sombreado del ángulo θ */}
        {sectorPath && (
          <path d={sectorPath} fill={COLORS.violetSoft} stroke={COLORS.violet} strokeWidth="1.6" opacity="0.86" />
        )}

        {/* Recta tangente vertical en x = 1 */}
        {showTan && (
          <line x1={tanX} y1={52} x2={tanX} y2={cy + R + 16} stroke={COLORS.borderSubtle} strokeWidth="1.2" strokeDasharray="3 4" />
        )}

        {/* Proyecciones cos(θ) y sin(θ) */}
        {showProjections && (
          <g>
            {/* Triángulo rectángulo relleno suave */}
            <polygon
              points={`${cx},${cy} ${px},${cy} ${px},${py}`}
              fill={COLORS.cyanSoft}
              opacity="0.34"
            />
            {/* cos(θ) horizontal (cyan) */}
            <line x1={cx} y1={cy} x2={px} y2={cy} stroke={COLORS.cyan} strokeWidth="3.8" strokeLinecap="round" />
            {/* sin(θ) vertical (emerald) */}
            <line x1={px} y1={cy} x2={px} y2={py} stroke={COLORS.emerald} strokeWidth="3.8" strokeLinecap="round" />
          </g>
        )}

        {/* Segmento tangente tan(θ) (amber) */}
        {showTan && tanFinite && data.tanVal !== null && (
          <g>
            <line
              x1={cx}
              y1={cy}
              x2={tanX}
              y2={tanEndY}
              stroke={COLORS.amber}
              strokeWidth="1.2"
              strokeDasharray="4 4"
              opacity="0.7"
            />
            <line x1={tanX} y1={cy} x2={tanX} y2={tanEndY} stroke={COLORS.amber} strokeWidth="4" strokeLinecap="round" />
            <circle cx={tanX} cy={tanEndY} r="4.5" fill={COLORS.amber} />
          </g>
        )}

        {/* Radio r = 1 */}
        <line x1={cx} y1={cy} x2={px} y2={py} stroke={COLORS.textPrimary} strokeWidth="2.6" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="4.5" fill={COLORS.bgSurfaceStrong} stroke={COLORS.textPrimary} strokeWidth="2" />
        <circle cx={px} cy={py} r="7.5" fill={COLORS.bgSurfaceStrong} stroke={COLORS.violet} strokeWidth="2.8" />

        {/* Etiqueta del punto (cos, sin) con cápsula opaca para no cruzarse con la tangente */}
        {(() => {
          const coordText = `(${formatNum(data.cosVal, 2)}, ${formatNum(data.sinVal, 2)})`;
          const pillW = Math.max(76, coordText.length * 6.5 + 14);
          const placeLeft = data.cosVal >= 0.45;
          const tx = placeLeft
            ? clamp(px - 10 - pillW, 24, 340 - pillW)
            : clamp(px + 12, 24, 340 - pillW);
          const ty = clamp(py + (data.sinVal >= 0 ? -24 : 8), 44, H - 30);
          return (
            <g>
              <rect
                x={tx}
                y={ty}
                width={pillW}
                height={20}
                rx="10"
                fill={COLORS.bgSurfaceStrong}
                stroke={COLORS.violet}
                strokeWidth="1.2"
              />
              <text
                x={tx + pillW / 2}
                y={ty + 13.5}
                textAnchor="middle"
                fill={COLORS.textPrimary}
                fontSize="10"
                fontWeight="800"
                className="font-mono-num"
              >
                {coordText}
              </text>
            </g>
          );
        })()}

        {/* Panel derecho con badge radianes + cuadrante + sin, cos, tan */}
        <g transform="translate(384, 52)">
          <rect width={300} height={262} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

          {/* Badge de radianes y cuadrante */}
          <rect x={18} y={18} width={264} height={42} rx="12" fill={COLORS.violetSoft} stroke={COLORS.violet} strokeWidth="1.5" />
          <text x={32} y={44} fill={COLORS.violet} fontSize="14.5" fontWeight="800" className="font-mono-num">
            θ = {formatNum(data.angleDeg, 1)}° = {data.radiansText}
          </text>
          <text x={268} y={43} textAnchor="end" fill={COLORS.textPrimary} fontSize="11.5" fontWeight="800">
            Cuad. {data.quadrant}
          </text>

          {/* cos(θ) */}
          <rect x={18} y={76} width={264} height={50} rx="12" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.5" />
          <text x={32} y={96} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            COSENO (eje horizontal)
          </text>
          <text x={32} y={116} fill={COLORS.cyan} fontSize="16" fontWeight="800" className="font-mono-num">
            cos(θ) = {formatNum(data.cosVal, 4)}
          </text>

          {/* sin(θ) */}
          <rect x={18} y={136} width={264} height={50} rx="12" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.5" />
          <text x={32} y={156} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            SENO (eje vertical)
          </text>
          <text x={32} y={176} fill={COLORS.emerald} fontSize="16" fontWeight="800" className="font-mono-num">
            sin(θ) = {formatNum(data.sinVal, 4)}
          </text>

          {/* tan(θ) */}
          <rect x={18} y={196} width={264} height={50} rx="12" fill={COLORS.amberSoft} stroke={COLORS.amber} strokeWidth="1.5" />
          <text x={32} y={216} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            TANGENTE (sin / cos)
          </text>
          <text x={32} y={236} fill={COLORS.amber} fontSize="16" fontWeight="800" className="font-mono-num">
            tan(θ) = {data.tanVal === null ? 'indefinida (±∞)' : formatNum(data.tanVal, 4)}
          </text>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-cyan)]" />
          cos(θ) horizontal
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-emerald)]" />
          sin(θ) vertical
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-amber)]" />
          tan(θ) en x = 1
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-violet)]" />
          Ángulo θ ({data.radiansText})
        </span>
      </div>
    </div>
  );
};
