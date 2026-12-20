import React from 'react';
import type { NormalCurveData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  clamp,
  formatNum,
  formatSigned,
  type VisualizerCommonProps,
} from './vizHelpers';

function gaussPdf(z: number): number {
  return Math.exp(-0.5 * z * z);
}

export const NormalCurveViz: React.FC<VisualizerCommonProps<NormalCurveData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 356;

  const showBands = activeStep >= 1 || totalSteps <= 1;
  const showTarget = activeStep >= 2 || totalSteps <= 2;

  const mean = data.mean;
  const sd = Math.max(1e-6, Math.abs(data.stdDev || 1));

  // Coordenadas del gráfico de la campana de Gauss
  const left = 48;
  const right = W - 48;
  const plotW = right - left;
  const baseY = 216;
  const peakH = 144;
  const zMin = -3.6;
  const zMax = 3.6;

  const toX = (z: number) => left + ((z - zMin) / (zMax - zMin)) * plotW;
  const toY = (z: number) => baseY - gaussPdf(z) * peakH;

  const buildAreaPath = (zA: number, zB: number, steps = 48) => {
    let d = `M ${toX(zA)} ${baseY}`;
    for (let i = 0; i <= steps; i++) {
      const z = zA + ((zB - zA) * i) / steps;
      d += ` L ${toX(z).toFixed(2)} ${toY(z).toFixed(2)}`;
    }
    d += ` L ${toX(zB)} ${baseY} Z`;
    return d;
  };

  const buildCurvePath = (steps = 120) => {
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const z = zMin + ((zMax - zMin) * i) / steps;
      d += `${i === 0 ? 'M' : 'L'} ${toX(z).toFixed(2)} ${toY(z).toFixed(2)} `;
    }
    return d;
  };

  const zClamped = clamp(data.zScore, -3.4, 3.4);
  const targetXPos = toX(zClamped);
  const targetYPos = toY(zClamped);

  const ticks = [-3, -2, -1, 0, 1, 2, 3];

  // Mini comparativa inferior: Mediana vs Media con outlier
  const cmpLeft = 220;
  const cmpRight = 664;
  const cmpMin = Math.min(mean, data.medianExample, data.outlierMeanExample);
  const cmpMax = Math.max(mean, data.medianExample, data.outlierMeanExample);
  const cmpSpan = Math.max(1, cmpMax - cmpMin);
  const toCmpX = (val: number) => cmpLeft + ((val - cmpMin) / cmpSpan) * (cmpRight - cmpLeft);

  const badgeX = clamp(targetXPos - 64, left, right - 128);
  const badgeY = Math.max(44, targetYPos - 52);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Distribución normal para ${problemText ?? `media ${formatNum(mean)}, desviación ${formatNum(sd)}`}: z = ${formatSigned(data.zScore, 2)}, percentil aproximado ${formatNum(data.approxPercentile, 1)}%`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Campana de Gauss y puntuación z (Regla 68–95–99.7)
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13.5" fontWeight="800" className="font-mono-num">
          {showTarget ? `z = ${formatSigned(data.zScore, 2)} · P${formatNum(data.approxPercentile, 0)}` : `μ = ${formatNum(mean, 1)} · σ = ${formatNum(sd, 1)}`}
        </text>

        {/* Banda ±2σ (95%) */}
        <g style={{ opacity: showBands ? 1 : 0.25, transition: 'opacity 320ms ease' }}>
          <path d={buildAreaPath(-2, 2, 60)} fill={COLORS.violetSoft} opacity="0.82" />
          {/* Banda ±1σ (68%) */}
          <path d={buildAreaPath(-1, 1, 48)} fill={COLORS.cyanSoft} opacity="0.96" />

          {/* Etiquetas de bandas */}
          <text x={toX(0)} y={baseY - 62} textAnchor="middle" fill={COLORS.cyan} fontSize="13" fontWeight="800">
            ±1σ · 68%
          </text>
          <text x={toX(-1.55)} y={baseY - 22} textAnchor="middle" fill={COLORS.violet} fontSize="10.5" fontWeight="700">
            13.5%
          </text>
          <text x={toX(1.55)} y={baseY - 22} textAnchor="middle" fill={COLORS.violet} fontSize="10.5" fontWeight="700">
            13.5%
          </text>
          <text x={left + 6} y={62} textAnchor="start" fill={COLORS.violet} fontSize="10" fontWeight="700">
            ±2σ = 95% del área total
          </text>
        </g>

        {/* Curva suave de Gauss */}
        <path
          d={buildCurvePath(120)}
          fill="none"
          stroke={COLORS.cyan}
          strokeWidth="2.8"
          strokeLinecap="round"
          className="anim-draw"
        />

        {/* Eje horizontal */}
        <line x1={left - 8} y1={baseY} x2={right + 8} y2={baseY} stroke={COLORS.borderStrong} strokeWidth="1.8" />

        {/* Ticks de μ + k·σ */}
        {ticks.map((k) => {
          const x = toX(k);
          const val = mean + k * sd;
          const isMean = k === 0;
          return (
            <g key={`tk-${k}`}>
              <line
                x1={x}
                y1={isMean ? baseY - peakH : baseY - 5}
                x2={x}
                y2={baseY + 6}
                stroke={isMean ? COLORS.textPrimary : COLORS.borderStrong}
                strokeWidth={isMean ? 1.5 : 1.2}
                strokeDasharray={isMean ? '4 4' : undefined}
                opacity={isMean ? 0.55 : 1}
              />
              <text x={x} y={baseY + 20} textAnchor="middle" fill={isMean ? COLORS.textPrimary : COLORS.textMuted} fontSize="10" fontWeight={isMean ? 800 : 600} className="font-mono-num">
                {formatNum(val, 1)}
              </text>
              <text x={x} y={baseY + 33} textAnchor="middle" fill={COLORS.textMuted} fontSize="9" fontWeight="600">
                {k === 0 ? 'μ' : `${k > 0 ? `+${k}` : `−${Math.abs(k)}`}σ`}
              </text>
            </g>
          );
        })}

        {/* Línea vertical en targetX con badge z y percentil */}
        <g style={{ opacity: showTarget ? 1 : 0.25, transition: 'opacity 320ms ease' }}>
          <line
            x1={targetXPos}
            y1={badgeY + 36}
            x2={targetXPos}
            y2={baseY}
            stroke={COLORS.emerald}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx={targetXPos} cy={targetYPos} r="5.5" fill={COLORS.bgSurfaceStrong} stroke={COLORS.emerald} strokeWidth="2.5" />

          {/* Badge */}
          <rect x={badgeX} y={badgeY} width={128} height={36} rx="11" fill={COLORS.bgSurfaceStrong} stroke={COLORS.emerald} strokeWidth="1.7" />
          <text x={badgeX + 64} y={badgeY + 15} textAnchor="middle" fill={COLORS.emerald} fontSize="11.5" fontWeight="800" className="font-mono-num">
            z = {formatSigned(data.zScore, 2)} (x={formatNum(data.targetX, 1)})
          </text>
          <text x={badgeX + 64} y={badgeY + 29} textAnchor="middle" fill={COLORS.textSecondary} fontSize="9.5" fontWeight="700">
            ≈ Percentil {formatNum(data.approxPercentile, 1)}%
          </text>
        </g>

        {/* Mini-comparativa inferior: Mediana estable vs Media afectada por outlier */}
        <g>
          <rect x={36} y={272} width={648} height={68} rx="14" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

          <text x={52} y={294} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            ROBUSTEZ ANTE OUTLIERS
          </text>
          <text x={52} y={311} fill={COLORS.textPrimary} fontSize="11.5" fontWeight="700">
            Mediana estable vs Media
          </text>
          <text x={52} y={326} fill={COLORS.textMuted} fontSize="9.5">
            Un valor extremo arrastra la media
          </text>

          {/* Línea comparativa */}
          <line x1={cmpLeft} y1={306} x2={cmpRight} y2={306} stroke={COLORS.borderStrong} strokeWidth="3" strokeLinecap="round" />

          {/* Flecha de desplazamiento entre mediana y media con outlier */}
          <line
            x1={toCmpX(data.medianExample)}
            y1={306}
            x2={toCmpX(data.outlierMeanExample)}
            y2={306}
            stroke={COLORS.rose}
            strokeWidth="3"
            opacity="0.7"
          />

          {/* Mediana estable */}
          <circle cx={toCmpX(data.medianExample)} cy={306} r="7" fill={COLORS.emerald} stroke={COLORS.bgSurfaceStrong} strokeWidth="2" />
          <text
            x={clamp(toCmpX(data.medianExample), cmpLeft + 36, cmpRight - 40)}
            y={292}
            textAnchor="middle"
            fill={COLORS.emerald}
            fontSize="10"
            fontWeight="800"
            className="font-mono-num"
          >
            Mediana: {formatNum(data.medianExample, 1)}
          </text>

          {/* Media afectada */}
          <circle cx={toCmpX(data.outlierMeanExample)} cy={306} r="7" fill={COLORS.rose} stroke={COLORS.bgSurfaceStrong} strokeWidth="2" />
          <text
            x={clamp(toCmpX(data.outlierMeanExample), cmpLeft + 48, cmpRight - 44)}
            y={326}
            textAnchor="middle"
            fill={COLORS.rose}
            fontSize="10"
            fontWeight="800"
            className="font-mono-num"
          >
            Media c/ outlier: {formatNum(data.outlierMeanExample, 1)}
          </text>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          ±1σ (68%): [{formatNum(data.band68[0], 1)}, {formatNum(data.band68[1], 1)}]
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-violet)] bg-[var(--accent-violet-soft)]" />
          ±2σ (95%): [{formatNum(data.band95[0], 1)}, {formatNum(data.band95[1], 1)}]
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-emerald)]" />
          Objetivo x = {formatNum(data.targetX, 1)}
        </span>
      </div>
    </div>
  );
};
