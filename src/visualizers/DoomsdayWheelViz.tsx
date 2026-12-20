import React, { useId } from 'react';
import type { DoomsdayWheelData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatSigned,
  sanitizeSvgId,
  type VisualizerCommonProps,
} from './vizHelpers';

const WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function describeArc(cx: number, cy: number, r: number, startIdx: number, endIdx: number): string {
  const startAngle = -Math.PI / 2 + (startIdx / 7) * Math.PI * 2;
  const deltaSteps = ((endIdx - startIdx) % 7 + 7) % 7;
  if (deltaSteps === 0) return '';
  const endAngle = startAngle + (deltaSteps / 7) * Math.PI * 2;
  const x1 = cx + Math.cos(startAngle) * r;
  const y1 = cy + Math.sin(startAngle) * r;
  const x2 = cx + Math.cos(endAngle) * r;
  const y2 = cy + Math.sin(endAngle) * r;
  const largeArc = deltaSteps > 3.5 ? 1 : 0;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
}

export const DoomsdayWheelViz: React.FC<VisualizerCommonProps<DoomsdayWheelData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId);

  const W = 720;
  const H = 342;

  const cx = 192;
  const cy = 184;
  const R = 104;

  const showYearDoom = activeStep >= 1 || totalSteps <= 1;
  const showFinal = activeStep >= 2 || totalSteps <= 2;

  const getPos = (dayIdx: number, radius = R) => {
    const mod = ((Math.round(dayIdx) % 7) + 7) % 7;
    const angle = -Math.PI / 2 + (mod / 7) * Math.PI * 2;
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  };

  const anchorPos = getPos(data.centuryAnchorDay, R - 26);
  const doomPos = getPos(data.yearDoomsday, R - 26);
  const finalPos = getPos(data.finalWeekday, R - 26);

  const arcYear = describeArc(cx, cy, R - 34, data.centuryAnchorDay, data.yearDoomsday);
  const arcFinal = describeArc(cx, cy, R - 48, data.yearDoomsday, data.finalWeekday);

  const dateLabel = `${String(data.day).padStart(2, '0')}/${String(data.month).padStart(2, '0')}/${data.year}`;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Rueda Doomsday para ${problemText ?? dateLabel}: el día de la semana es ${data.finalWeekdayName}`}
      >
        <defs>
          <marker id={`dd-arr-a-${uid}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.amber} />
          </marker>
          <marker id={`dd-arr-e-${uid}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.emerald} />
          </marker>
        </defs>

        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Algoritmo Doomsday de Conway (Mód 7)
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13.5" fontWeight="800" className="font-mono-num">
          {dateLabel} → {data.finalWeekdayName}
        </text>

        {/* Rueda modular de 7 días */}
        <g>
          <circle cx={cx} cy={cy} r={R} fill={COLORS.bgElevated} stroke={COLORS.borderStrong} strokeWidth="2" />
          <circle cx={cx} cy={cy} r={R - 48} fill="none" stroke={COLORS.borderSubtle} strokeDasharray="3 4" />

          {/* Arco de giro: ancla de siglo → Doomsday del año */}
          {showYearDoom && arcYear && (
            <path
              d={arcYear}
              fill="none"
              stroke={COLORS.amber}
              strokeWidth="3"
              strokeLinecap="round"
              markerEnd={`url(#dd-arr-a-${uid})`}
              className="anim-draw"
            />
          )}

          {/* Arco de salto final: Doomsday → día exacto de la fecha */}
          {showFinal && arcFinal && (
            <path
              d={arcFinal}
              fill="none"
              stroke={COLORS.emerald}
              strokeWidth="3"
              strokeLinecap="round"
              markerEnd={`url(#dd-arr-e-${uid})`}
              className="anim-draw"
            />
          )}

          {/* Aguja del ancla de siglo */}
          <line
            x1={cx}
            y1={cy}
            x2={anchorPos.x}
            y2={anchorPos.y}
            stroke={COLORS.cyan}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {showYearDoom && (
            <line
              x1={cx}
              y1={cy}
              x2={doomPos.x}
              y2={doomPos.y}
              stroke={COLORS.amber}
              strokeWidth="2.2"
              strokeDasharray="4 3"
              strokeLinecap="round"
            />
          )}
          {showFinal && (
            <line
              x1={cx}
              y1={cy}
              x2={finalPos.x}
              y2={finalPos.y}
              stroke={COLORS.emerald}
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}

          <circle cx={cx} cy={cy} r="6.5" fill={COLORS.bgSurfaceStrong} stroke={COLORS.textPrimary} strokeWidth="2" />

          {/* Centro: día final o año */}
          <text x={cx} y={cy - 14} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            MÓD 7
          </text>

          {/* 7 nodos de la semana */}
          {WEEKDAYS_SHORT.map((label, idx) => {
            const p = getPos(idx, R);
            const isAnchor = idx === data.centuryAnchorDay;
            const isDoom = showYearDoom && idx === data.yearDoomsday;
            const isFinal = showFinal && idx === data.finalWeekday;

            const stroke = isFinal
              ? COLORS.emerald
              : isDoom
              ? COLORS.amber
              : isAnchor
              ? COLORS.cyan
              : COLORS.borderStrong;
            const fill = isFinal
              ? COLORS.emeraldSoft
              : isDoom
              ? COLORS.amberSoft
              : isAnchor
              ? COLORS.cyanSoft
              : COLORS.bgSurfaceStrong;

            return (
              <g key={`wd-${idx}`}>
                {(isAnchor || isDoom) && isFinal && (
                  <circle cx={p.x} cy={p.y} r="25" fill="none" stroke={COLORS.amber} strokeWidth="1.6" strokeDasharray="3 2" />
                )}
                <circle cx={p.x} cy={p.y} r="20" fill={fill} stroke={stroke} strokeWidth={isAnchor || isDoom || isFinal ? 2.6 : 1.2} />
                <text
                  x={p.x}
                  y={p.y + 4}
                  textAnchor="middle"
                  fill={isFinal ? COLORS.emerald : isDoom ? COLORS.amber : isAnchor ? COLORS.cyan : COLORS.textPrimary}
                  fontSize="11.5"
                  fontWeight="800"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </g>

        {/* Panel derecho: desglose de y/12, resto y resto/4 */}
        <g transform="translate(338, 54)">
          <rect width={346} height={264} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />
          <text x={20} y={24} fill={COLORS.textMuted} fontSize="10.5" fontWeight="700">
            CÁLCULO MENTAL DE {dateLabel}
          </text>

          {/* Paso 1: Ancla de siglo */}
          <rect x={18} y={36} width={310} height={38} rx="10" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.4" />
          <text x={30} y={59} fill={COLORS.textPrimary} fontSize="12.5" fontWeight="700">
            1. Ancla de siglo
          </text>
          <text x={316} y={59} textAnchor="end" fill={COLORS.cyan} fontSize="12.5" fontWeight="800" className="font-mono-num">
            {data.centuryAnchorName} ({data.centuryAnchorDay})
          </text>

          {/* Paso 2: y/12, resto y resto/4 */}
          <g transform="translate(18, 84)" style={{ opacity: showYearDoom ? 1 : 0.3, transition: 'opacity 300ms ease' }}>
            <text x={4} y={11} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              2. AÑO {String(data.yearInCentury).padStart(2, '0')} EN 3 NÚMEROS
            </text>
            <rect y={18} width={98} height={46} rx="10" fill={COLORS.bgSurfaceStrong} stroke={COLORS.amber} strokeWidth="1.3" />
            <text x={49} y={34} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              y ÷ 12
            </text>
            <text x={49} y={54} textAnchor="middle" fill={COLORS.amber} fontSize="16" fontWeight="800" className="font-mono-num">
              {data.q12}
            </text>

            <rect x={106} y={18} width={98} height={46} rx="10" fill={COLORS.bgSurfaceStrong} stroke={COLORS.amber} strokeWidth="1.3" />
            <text x={155} y={34} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              resto
            </text>
            <text x={155} y={54} textAnchor="middle" fill={COLORS.amber} fontSize="16" fontWeight="800" className="font-mono-num">
              {data.rem12}
            </text>

            <rect x={212} y={18} width={98} height={46} rx="10" fill={COLORS.bgSurfaceStrong} stroke={COLORS.amber} strokeWidth="1.3" />
            <text x={261} y={34} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              resto ÷ 4
            </text>
            <text x={261} y={54} textAnchor="middle" fill={COLORS.amber} fontSize="16" fontWeight="800" className="font-mono-num">
              {data.q4}
            </text>
          </g>

          {/* Doomsday del año */}
          <g transform="translate(18, 158)" style={{ opacity: showYearDoom ? 1 : 0.3, transition: 'opacity 300ms ease' }}>
            <rect width={310} height={36} rx="10" fill={COLORS.amberSoft} stroke={COLORS.amber} strokeWidth="1.3" />
            <text x={12} y={23} fill={COLORS.textPrimary} fontSize="12" fontWeight="700">
              Doomsday de {data.year}
            </text>
            <text x={298} y={23} textAnchor="end" fill={COLORS.amber} fontSize="12.5" fontWeight="800" className="font-mono-num">
              {data.yearDoomsdayName} (mód 7 = {data.yearDoomsday})
            </text>
          </g>

          {/* Paso 3: salto desde Doomsday del mes al día final */}
          <g transform="translate(18, 204)" style={{ opacity: showFinal ? 1 : 0.38, transition: 'opacity 320ms ease' }}>
            <rect width={310} height={46} rx="12" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.8" />
            <text x={14} y={18} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              3. SALTO: {data.monthDoomsdayDate}/{data.month} ({formatSigned(data.dayOffset)} días)
            </text>
            <text x={14} y={36} fill={COLORS.emerald} fontSize="15.5" fontWeight="800">
              {data.finalWeekdayName}
            </text>
            <text x={296} y={34} textAnchor="end" fill={COLORS.textPrimary} fontSize="12" fontWeight="700" className="font-mono-num">
              mód 7 = {data.finalWeekday}
            </text>
          </g>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-cyan)]" />
          Ancla de siglo ({data.centuryAnchorName})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-amber)]" />
          Doomsday {data.year} ({data.yearDoomsdayName})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-emerald)]" />
          Día exacto ({data.finalWeekdayName})
        </span>
      </div>
    </div>
  );
};
