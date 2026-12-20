import React, { useId } from 'react';
import type { SquareRootGeoData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  sanitizeSvgId,
  type VisualizerCommonProps,
} from './vizHelpers';

export const SquareRootGeoViz: React.FC<VisualizerCommonProps<SquareRootGeoData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId);

  const W = 720;
  const H = 335;

  const showDetail = activeStep >= 1 || totalSteps <= 1;
  const showFinal = activeStep >= Math.max(totalSteps - 1, 2) || totalSteps <= 2;

  if (data.mode === 'sqrt') {
    const sqX = 86;
    const sqY = 66;
    const basePx = data.remainder > 0 ? 156 : 204;
    const gnomonPx = data.remainder > 0 ? 48 : 0;

    return (
      <div className="w-full">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className={SVG_CLASS_NAME}
          role="img"
          aria-label={`Raíz cuadrada geométrica para ${problemText ?? `√${data.input}`}: base ${formatNum(data.base)}, resto ${formatNum(data.remainder)}, aproximación ${formatNum(data.result)}`}
        >
          {/* Encabezado */}
          <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
            Geometría de √{formatNum(data.input)}: cuadrado base + gnomon
          </text>
          <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13" fontWeight="700" className="font-mono-num">
            {data.isExact ? `Exacta: ${formatNum(data.exactResult)}` : `≈ ${formatNum(data.result, 3)}`}
          </text>

          {/* Cuadrado base */}
          <rect
            x={sqX}
            y={sqY}
            width={basePx}
            height={basePx}
            rx="6"
            fill={COLORS.cyanSoft}
            stroke={COLORS.cyan}
            strokeWidth="2.2"
          />
          <text
            x={sqX + basePx / 2}
            y={sqY + basePx / 2 - 4}
            textAnchor="middle"
            fill={COLORS.textPrimary}
            fontSize="16"
            fontWeight="800"
            className="font-mono-num"
          >
            {formatNum(data.base)}²
          </text>
          <text
            x={sqX + basePx / 2}
            y={sqY + basePx / 2 + 18}
            textAnchor="middle"
            fill={COLORS.cyan}
            fontSize="15"
            fontWeight="700"
            className="font-mono-num"
          >
            = {formatNum(data.baseSquare)}
          </text>

          {/* Borde L (gnomon) que representa el resto */}
          {data.remainder > 0 && (
            <g style={{ opacity: showDetail ? 1 : 0.25, transition: 'opacity 320ms ease' }} className={showDetail ? 'anim-pop' : undefined}>
              <path
                d={`M ${sqX + basePx} ${sqY} H ${sqX + basePx + gnomonPx} V ${sqY + basePx + gnomonPx} H ${sqX} V ${sqY + basePx} H ${sqX + basePx} Z`}
                fill={COLORS.amberSoft}
                stroke={COLORS.amber}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <text
                x={sqX + basePx + gnomonPx / 2}
                y={sqY + basePx / 2 + 4}
                textAnchor="middle"
                fill={COLORS.amber}
                fontSize="11.5"
                fontWeight="800"
                className="font-mono-num"
                transform={`rotate(-90 ${sqX + basePx + gnomonPx / 2} ${sqY + basePx / 2 + 4})`}
              >
                Resto = {formatNum(data.remainder)}
              </text>
              <text
                x={sqX + basePx / 2}
                y={sqY + basePx + gnomonPx / 2 + 5}
                textAnchor="middle"
                fill={COLORS.amber}
                fontSize="11.5"
                fontWeight="700"
                className="font-mono-num"
              >
                largo ≈ 2 × {formatNum(data.base)} = {formatNum(2 * data.base)}
              </text>
            </g>
          )}

          {/* Dimensiones */}
          <text x={sqX + basePx / 2} y={sqY - 12} textAnchor="middle" fill={COLORS.cyan} fontSize="12.5" fontWeight="700" className="font-mono-num">
            lado = {formatNum(data.base)}
          </text>
          <text x={sqX - 12} y={sqY + basePx / 2 + 4} textAnchor="end" fill={COLORS.cyan} fontSize="12.5" fontWeight="700" className="font-mono-num">
            {formatNum(data.base)}
          </text>

          {/* Panel derecho explicativo */}
          <g transform="translate(342, 66)">
            <rect width={342} height={212} rx="16" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />
            <text x={20} y={28} fill={COLORS.textMuted} fontSize="11" fontWeight="700">
              {data.isExact ? 'RAÍZ EXACTA' : 'APROXIMACIÓN DE HERÓN / GNOMON'}
            </text>

            <rect x={20} y={44} width={302} height={38} rx="9" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.2" />
            <text x={32} y={68} fill={COLORS.textPrimary} fontSize="13.5" fontWeight="700" className="font-mono-num">
              Base: {formatNum(data.base)}² = {formatNum(data.baseSquare)}
            </text>

            {data.isExact ? (
              <g transform="translate(20, 98)">
                <rect width={302} height={44} rx="10" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.6" />
                <text x={151} y={28} textAnchor="middle" fill={COLORS.emerald} fontSize="14.5" fontWeight="800">
                  ¡Cuadrado perfecto! Resto = 0
                </text>
              </g>
            ) : (
              <g style={{ opacity: showDetail ? 1 : 0.35, transition: 'opacity 300ms ease' }}>
                <rect x={20} y={94} width={302} height={40} rx="9" fill={COLORS.amberSoft} stroke={COLORS.amber} strokeWidth="1.2" />
                <text x={32} y={119} fill={COLORS.textPrimary} fontSize="13" fontWeight="700" className="font-mono-num">
                  Resto / (2·base) = {formatNum(data.remainder)} / {formatNum(2 * data.base)}
                </text>
              </g>
            )}

            <g transform="translate(20, 150)" style={{ opacity: showFinal ? 1 : 0.4 }}>
              <rect width={302} height={46} rx="10" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.6" />
              <text x={151} y={29} textAnchor="middle" fill={COLORS.emerald} fontSize="15.5" fontWeight="800" className="font-mono-num">
                {data.formulaLabel || `√${formatNum(data.input)} ≈ ${formatNum(data.result, 3)}`}
              </text>
            </g>
          </g>
        </svg>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
            Cuadrado perfecto cercano ({formatNum(data.baseSquare)})
          </span>
          {data.remainder > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
              Gnomon sobrante ({formatNum(data.remainder)})
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
            {data.isExact ? 'Resultado exacto' : 'Aproximación rápida'}
          </span>
        </div>
      </div>
    );
  }

  // Modo 'square': (base + offset)² = base² + 2·base·offset + offset²
  const isNeg = data.offset < 0;
  const absOff = Math.abs(data.offset);
  const crossTerm = 2 * data.base * data.offset;
  const offSq = data.offset * data.offset;

  const ox = 86;
  const oy = 68;
  const sqFull = 204;
  const offPx = absOff === 0 ? 0 : Math.max(46, Math.min(68, sqFull * 0.27));
  const basePx = sqFull - offPx;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Cuadrado geométrico para ${problemText ?? `${data.input}²`}: (${formatNum(data.base)} ${data.offset >= 0 ? '+' : '−'} ${formatNum(absOff)})² = ${formatNum(data.result)}`}
      >
        <defs>
          <pattern id={`sq-sub-${uid}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke={COLORS.rose} strokeWidth="2.2" strokeOpacity="0.55" />
          </pattern>
        </defs>

        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Expansión de cuadrado: ({formatNum(data.base)} {data.offset >= 0 ? '+' : '−'} {formatNum(absOff)})²
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13" fontWeight="700" className="font-mono-num">
          {formatNum(data.input)}² = {formatNum(data.result)}
        </text>

        {/* Geometría del cuadrado */}
        <g>
          {/* Cuadrado base */}
          <rect
            x={ox}
            y={oy}
            width={basePx}
            height={basePx}
            rx="5"
            fill={COLORS.cyanSoft}
            stroke={COLORS.cyan}
            strokeWidth="2"
          />
          <text
            x={ox + basePx / 2}
            y={oy + basePx / 2 - 4}
            textAnchor="middle"
            fill={COLORS.textPrimary}
            fontSize="14"
            fontWeight="800"
            className="font-mono-num"
          >
            {isNeg ? `${formatNum(data.input)}²` : `${formatNum(data.base)}²`}
          </text>
          <text
            x={ox + basePx / 2}
            y={oy + basePx / 2 + 16}
            textAnchor="middle"
            fill={COLORS.cyan}
            fontSize="12"
            fontWeight="700"
            className="font-mono-num"
          >
            {isNeg ? '(buscado)' : `= ${formatNum(data.baseSquare)}`}
          </text>

          {/* Franjas laterales */}
          {absOff > 0 && (
            <g style={{ opacity: showDetail ? 1 : 0.3, transition: 'opacity 300ms ease' }}>
              <rect
                x={ox + basePx}
                y={oy}
                width={offPx}
                height={basePx}
                rx="4"
                fill={isNeg ? `url(#sq-sub-${uid})` : COLORS.amberSoft}
                stroke={isNeg ? COLORS.rose : COLORS.amber}
                strokeWidth="1.6"
              />
              <text
                x={ox + basePx + offPx / 2}
                y={oy + basePx / 2 + 4}
                textAnchor="middle"
                fill={isNeg ? COLORS.rose : COLORS.amber}
                fontSize="11"
                fontWeight="700"
                className="font-mono-num"
              >
                {isNeg ? '−' : '+'}{formatNum(data.base * absOff)}
              </text>

              <rect
                x={ox}
                y={oy + basePx}
                width={basePx}
                height={offPx}
                rx="4"
                fill={isNeg ? `url(#sq-sub-${uid})` : COLORS.amberSoft}
                stroke={isNeg ? COLORS.rose : COLORS.amber}
                strokeWidth="1.6"
              />
              <text
                x={ox + basePx / 2}
                y={oy + basePx + offPx / 2 + 4}
                textAnchor="middle"
                fill={isNeg ? COLORS.rose : COLORS.amber}
                fontSize="11"
                fontWeight="700"
                className="font-mono-num"
              >
                {isNeg ? '−' : '+'}{formatNum(data.base * absOff)}
              </text>

              {/* Esquina offset² (siempre se suma!) */}
              <rect
                x={ox + basePx}
                y={oy + basePx}
                width={offPx}
                height={offPx}
                rx="4"
                fill={COLORS.violetSoft}
                stroke={COLORS.violet}
                strokeWidth="1.8"
              />
              <text
                x={ox + basePx + offPx / 2}
                y={oy + basePx + offPx / 2 + 4}
                textAnchor="middle"
                fill={COLORS.violet}
                fontSize="11"
                fontWeight="800"
                className="font-mono-num"
              >
                +{formatNum(offSq)}
              </text>
            </g>
          )}

          {/* Etiquetas de lados */}
          <text x={ox + basePx / 2} y={oy - 10} textAnchor="middle" fill={COLORS.cyan} fontSize="11.5" fontWeight="700" className="font-mono-num">
            {formatNum(isNeg ? data.input : data.base)}
          </text>
          {absOff > 0 && (
            <text x={ox + basePx + offPx / 2} y={oy - 10} textAnchor="middle" fill={isNeg ? COLORS.rose : COLORS.amber} fontSize="11.5" fontWeight="700" className="font-mono-num">
              {formatNum(absOff)}
            </text>
          )}
          <text x={ox + sqFull / 2} y={oy + sqFull + 20} textAnchor="middle" fill={COLORS.textMuted} fontSize="11" fontWeight="600">
            {isNeg ? `Cuadrado exterior = ${formatNum(data.base)}² = ${formatNum(data.baseSquare)}` : `Lado total = ${formatNum(data.input)}`}
          </text>
        </g>

        {/* Panel derecho con desglose algebraico */}
        <g transform="translate(344, 66)">
          <rect width={340} height={214} rx="16" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />
          <text x={20} y={28} fill={COLORS.textMuted} fontSize="11" fontWeight="700">
            TRINOMIO CUADRADO MENTAL
          </text>

          <rect x={20} y={42} width={300} height={32} rx="8" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.2" />
          <text x={32} y={63} fill={COLORS.textPrimary} fontSize="13" fontWeight="700" className="font-mono-num">
            {formatNum(data.base)}² = {formatNum(data.baseSquare)}
          </text>

          <rect x={20} y={82} width={300} height={32} rx="8" fill={isNeg ? COLORS.roseSoft : COLORS.amberSoft} stroke={isNeg ? COLORS.rose : COLORS.amber} strokeWidth="1.2" />
          <text x={32} y={103} fill={COLORS.textPrimary} fontSize="13" fontWeight="700" className="font-mono-num">
            {crossTerm >= 0 ? '+' : '−'} 2·{formatNum(data.base)}·{formatNum(absOff)} = {crossTerm >= 0 ? '+' : '−'}{formatNum(Math.abs(crossTerm))}
          </text>

          <rect x={20} y={122} width={300} height={32} rx="8" fill={COLORS.violetSoft} stroke={COLORS.violet} strokeWidth="1.2" />
          <text x={32} y={143} fill={COLORS.textPrimary} fontSize="13" fontWeight="700" className="font-mono-num">
            + {formatNum(absOff)}² = +{formatNum(offSq)}
          </text>

          <g style={{ opacity: showFinal ? 1 : 0.45 }}>
            <rect x={20} y={164} width={300} height={38} rx="10" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.6" />
            <text x={170} y={188} textAnchor="middle" fill={COLORS.emerald} fontSize="15.5" fontWeight="800" className="font-mono-num">
              Total = {formatNum(data.result)}
            </text>
          </g>
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Cuadrado base ({formatNum(data.baseSquare)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-sm border ${
              isNeg
                ? 'border-[var(--accent-rose)] bg-[var(--accent-rose-soft)]'
                : 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]'
            }`}
          />
          {isNeg ? 'Rectángulos restados' : 'Rectángulos sumados'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-violet)] bg-[var(--accent-violet-soft)]" />
          Esquina +{formatNum(offSq)} (siempre positiva)
        </span>
      </div>
    </div>
  );
};
