import React from 'react';
import type { FractionButterflyData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  clamp,
  formatNum,
  formatSigned,
  type VisualizerCommonProps,
} from './vizHelpers';

export const FractionButterflyViz: React.FC<VisualizerCommonProps<FractionButterflyData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 348;

  const showWings = activeStep >= 1 || totalSteps <= 1;
  const showSum = activeStep >= 2 || totalSteps <= 2;
  const showReduced = activeStep >= Math.max(totalSteps - 1, 2) || totalSteps <= 2;

  const isNegativeB = data.numB < 0;
  const opSign = isNegativeB ? '−' : '+';
  const absNumB = Math.abs(data.numB);

  // Coordenadas centrales de la mariposa
  const leftX = 165;
  const rightX = 325;
  const topY = 104;
  const botY = 178;
  const midX = (leftX + rightX) / 2;

  // Barras proporcionales (panel derecho)
  const fracA = data.denA !== 0 ? data.numA / data.denA : 0;
  const fracB = data.denB !== 0 ? data.numB / data.denB : 0;
  const maxBarVal = Math.max(1, Math.abs(fracA), Math.abs(fracB), Math.abs(data.decimalResult));
  const barTrackW = 190;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Método mariposa para fracciones ${problemText ?? `${data.numA}/${data.denA} ${opSign} ${absNumB}/${data.denB}`}, resultado ${data.reducedNum}/${data.reducedDen}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Mariposa de fracciones: productos cruzados
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13" fontWeight="700" className="font-mono-num">
          ≈ {formatNum(data.decimalResult, 4)}
        </text>

        {/* Lienzo izquierdo: Diagrama Mariposa */}
        <g>
          <rect
            x={36}
            y={46}
            width={418}
            height={224}
            rx="18"
            fill={COLORS.bgElevated}
            stroke={COLORS.borderSubtle}
          />

          {/* Alas translúcidas cruzadas */}
          <g style={{ opacity: showWings ? 1 : 0.2, transition: 'opacity 320ms ease' }}>
            {/* Ala izquierda: numA × denB (cyan) */}
            <ellipse
              cx={midX}
              cy={(topY + botY) / 2}
              rx={106}
              ry={34}
              transform={`rotate(24.5 ${midX} ${(topY + botY) / 2})`}
              fill={COLORS.cyanSoft}
              stroke={COLORS.cyan}
              strokeWidth="2"
              className={showWings ? 'anim-pop' : undefined}
            />
            {/* Ala derecha: numB × denA (amber) */}
            <ellipse
              cx={midX}
              cy={(topY + botY) / 2}
              rx={106}
              ry={34}
              transform={`rotate(-24.5 ${midX} ${(topY + botY) / 2})`}
              fill={COLORS.amberSoft}
              stroke={COLORS.amber}
              strokeWidth="2"
              className={showWings ? 'anim-pop' : undefined}
            />

            {/* Antenas con productos de alas */}
            <path d={`M ${leftX - 8} ${topY - 22} Q ${leftX - 18} ${topY - 40} ${leftX - 38} ${topY - 38}`} fill="none" stroke={COLORS.cyan} strokeWidth="2" strokeLinecap="round" />
            <rect x={leftX - 112} y={topY - 52} width={82} height={28} rx="14" fill={COLORS.bgSurfaceStrong} stroke={COLORS.cyan} strokeWidth="1.8" />
            <text x={leftX - 71} y={topY - 33} textAnchor="middle" fill={COLORS.cyan} fontSize="13.5" fontWeight="800" className="font-mono-num">
              {formatNum(data.wingLeft)}
            </text>

            <path d={`M ${rightX + 8} ${topY - 22} Q ${rightX + 18} ${topY - 40} ${rightX + 38} ${topY - 38}`} fill="none" stroke={COLORS.amber} strokeWidth="2" strokeLinecap="round" />
            <rect x={rightX + 30} y={topY - 52} width={82} height={28} rx="14" fill={COLORS.bgSurfaceStrong} stroke={COLORS.amber} strokeWidth="1.8" />
            <text x={rightX + 71} y={topY - 33} textAnchor="middle" fill={COLORS.amber} fontSize="13.5" fontWeight="800" className="font-mono-num">
              {isNegativeB ? formatSigned(data.wingRight) : formatNum(data.wingRight)}
            </text>

            {/* Cola inferior: denominador común */}
            <path
              d={`M ${leftX} ${botY + 22} Q ${midX} ${botY + 76} ${rightX} ${botY + 22}`}
              fill={COLORS.violetSoft}
              stroke={COLORS.violet}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <rect x={midX - 52} y={botY + 42} width={104} height={28} rx="14" fill={COLORS.bgSurfaceStrong} stroke={COLORS.violet} strokeWidth="1.8" />
            <text x={midX} y={botY + 60} textAnchor="middle" fill={COLORS.violet} fontSize="12.5" fontWeight="800" className="font-mono-num">
              {formatNum(data.denA)}×{formatNum(data.denB)} = {formatNum(data.commonDen)}
            </text>
          </g>

          {/* Fracción izquierda */}
          <text x={leftX} y={topY + 8} textAnchor="middle" fill={COLORS.textPrimary} fontSize="24" fontWeight="800" className="font-mono-num">
            {formatNum(data.numA)}
          </text>
          <line x1={leftX - 24} y1={141} x2={leftX + 24} y2={141} stroke={COLORS.textPrimary} strokeWidth="2.8" strokeLinecap="round" />
          <text x={leftX} y={botY + 8} textAnchor="middle" fill={COLORS.textPrimary} fontSize="24" fontWeight="800" className="font-mono-num">
            {formatNum(data.denA)}
          </text>

          {/* Operador central */}
          <text x={midX} y={148} textAnchor="middle" fill={COLORS.textSecondary} fontSize="24" fontWeight="800">
            {opSign}
          </text>

          {/* Fracción derecha */}
          <text x={rightX} y={topY + 8} textAnchor="middle" fill={COLORS.textPrimary} fontSize="24" fontWeight="800" className="font-mono-num">
            {formatNum(absNumB)}
          </text>
          <line x1={rightX - 24} y1={141} x2={rightX + 24} y2={141} stroke={COLORS.textPrimary} strokeWidth="2.8" strokeLinecap="round" />
          <text x={rightX} y={botY + 8} textAnchor="middle" fill={COLORS.textPrimary} fontSize="24" fontWeight="800" className="font-mono-num">
            {formatNum(data.denB)}
          </text>
        </g>

        {/* Panel derecho: Barras proporcionales */}
        <g transform="translate(470, 46)">
          <rect width={214} height={224} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />
          <text x={16} y={24} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            COMPARACIÓN VISUAL
          </text>

          {/* Barra A */}
          <g transform="translate(12, 42)">
            <text x={0} y={12} fill={COLORS.cyan} fontSize="11" fontWeight="700" className="font-mono-num">
              {formatNum(data.numA)}/{formatNum(data.denA)} ({formatNum(fracA, 2)})
            </text>
            <rect x={0} y={18} width={barTrackW} height={18} rx="9" fill={COLORS.bgSurfaceStrong} stroke={COLORS.borderSubtle} />
            <rect
              x={0}
              y={18}
              width={clamp((Math.abs(fracA) / maxBarVal) * barTrackW, 4, barTrackW)}
              height={18}
              rx="9"
              fill={COLORS.cyan}
              opacity="0.82"
              style={{ transition: 'width 360ms ease' }}
            />
          </g>

          {/* Barra B */}
          <g transform="translate(12, 92)">
            <text x={0} y={12} fill={COLORS.amber} fontSize="11" fontWeight="700" className="font-mono-num">
              {isNegativeB ? `−${formatNum(absNumB)}` : formatNum(data.numB)}/{formatNum(data.denB)} ({formatNum(fracB, 2)})
            </text>
            <rect x={0} y={18} width={barTrackW} height={18} rx="9" fill={COLORS.bgSurfaceStrong} stroke={COLORS.borderSubtle} />
            <rect
              x={0}
              y={18}
              width={clamp((Math.abs(fracB) / maxBarVal) * barTrackW, 4, barTrackW)}
              height={18}
              rx="9"
              fill={COLORS.amber}
              opacity="0.82"
              style={{ transition: 'width 360ms ease' }}
            />
          </g>

          {/* Barra Resultado */}
          <g transform="translate(12, 146)" style={{ opacity: showSum ? 1 : 0.3, transition: 'opacity 300ms ease' }}>
            <text x={0} y={12} fill={COLORS.emerald} fontSize="11" fontWeight="800" className="font-mono-num">
              Total: {formatNum(data.reducedNum)}/{formatNum(data.reducedDen)} ({formatNum(data.decimalResult, 2)})
            </text>
            <rect x={0} y={18} width={barTrackW} height={22} rx="11" fill={COLORS.bgSurfaceStrong} stroke={COLORS.emerald} strokeWidth="1.2" />
            <rect
              x={0}
              y={18}
              width={clamp((Math.abs(data.decimalResult) / maxBarVal) * barTrackW, 4, barTrackW)}
              height={22}
              rx="11"
              fill={COLORS.emerald}
              style={{ transition: 'width 380ms ease' }}
            />
          </g>

          {/* Referencia unidad 1.0 si maxBarVal > 1 */}
          {maxBarVal > 1.05 && (
            <text x={12} y={208} fill={COLORS.textMuted} fontSize="9.5" fontWeight="600">
              Escala máx.: {formatNum(maxBarVal, 2)} unidades
            </text>
          )}
        </g>

        {/* Cinta inferior: suma bruta y simplificación por MCD */}
        <g transform="translate(36, 282)" style={{ opacity: showSum ? 1 : 0.32, transition: 'opacity 320ms ease' }}>
          <rect width={648} height={50} rx="14" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.6" />
          <text x={20} y={31} fill={COLORS.textPrimary} fontSize="14.5" fontWeight="700" className="font-mono-num">
            ({formatNum(data.wingLeft)} {opSign} {formatNum(Math.abs(data.wingRight))}) / {formatNum(data.commonDen)} = {formatNum(data.rawNumSum)} / {formatNum(data.commonDen)}
          </text>

          {showReduced && data.gcd > 1 ? (
            <g transform="translate(418, 8)">
              <rect width={214} height={34} rx="10" fill={COLORS.bgSurfaceStrong} stroke={COLORS.emerald} strokeWidth="1.6" />
              <text x={107} y={22} textAnchor="middle" fill={COLORS.emerald} fontSize="13.5" fontWeight="800" className="font-mono-num">
                ÷ MCD({data.gcd}) → {formatNum(data.reducedNum)}/{formatNum(data.reducedDen)}
              </text>
            </g>
          ) : (
            <text x={628} y={31} textAnchor="end" fill={COLORS.emerald} fontSize="14.5" fontWeight="800" className="font-mono-num">
              {data.reducedDen === 1 ? `= ${formatNum(data.reducedNum)}` : 'Irreducible ✓'}
            </text>
          )}
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-cyan)]" />
          Ala izquierda ({formatNum(data.numA)}×{formatNum(data.denB)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-amber)]" />
          Ala derecha ({formatNum(absNumB)}×{formatNum(data.denA)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-violet)]" />
          Denominador común ({formatNum(data.commonDen)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--accent-emerald)]" />
          Fracción final ({formatNum(data.reducedNum)}/{formatNum(data.reducedDen)})
        </span>
      </div>
    </div>
  );
};
