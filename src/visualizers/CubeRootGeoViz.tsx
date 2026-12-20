import React from 'react';
import type { CubeRootGeoData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  type VisualizerCommonProps,
} from './vizHelpers';

export const CubeRootGeoViz: React.FC<VisualizerCommonProps<CubeRootGeoData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 340;

  const showUnitMap = activeStep >= 1 || totalSteps <= 1;
  const showTens = activeStep >= 2 || totalSteps <= 2;
  const showFinal = activeStep >= Math.max(totalSteps - 1, 2) || totalSteps <= 2;

  const isMirror =
    data.lastDigit === 2 ||
    data.lastDigit === 3 ||
    data.lastDigit === 7 ||
    data.lastDigit === 8;

  // Geometría del cubo isométrico limpio
  const cx = 170;
  const cy = 180;
  const s = 74; // longitud proyectada de arista
  const dx = s * 0.866;
  const dy = s * 0.5;

  const pTop = `${cx},${cy - s}`;
  const pTopR = `${cx + dx},${cy - dy}`;
  const pCenter = `${cx},${cy}`;
  const pTopL = `${cx - dx},${cy - dy}`;
  const pBotL = `${cx - dx},${cy + dy}`;
  const pBot = `${cx},${cy + s}`;
  const pBotR = `${cx + dx},${cy + dy}`;

  const lastThree = String(Math.abs(Math.round(data.input)) % 1000).padStart(3, '0');
  const displayVal = data.isExact ? formatNum(data.exactResult) : formatNum(data.newtonRefined, 3);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Raíz cúbica geométrica para ${problemText ?? `∛${formatNum(data.input)}`}: resultado ${displayVal}, ${data.isExact ? 'cubo perfecto exacto' : 'aproximación Newton-Raphson'}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Raíz cúbica mental (∛n): espejo y decena
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13" fontWeight="800" className="font-mono-num">
          ∛{formatNum(data.input)} {data.isExact ? '=' : '≈'} {displayVal}
        </text>

        {/* Escena izquierda: Cubo isométrico translúcido */}
        <g transform="translate(0, -4)">
          {/* Sombra elíptica sutil bajo el cubo */}
          <ellipse cx={cx} cy={cy + s + 16} rx={dx * 0.85} ry={12} fill={COLORS.borderSubtle} opacity="0.5" />

          {/* Cara superior (cyan) */}
          <polygon
            points={`${pTop} ${pTopR} ${pCenter} ${pTopL}`}
            fill={COLORS.cyanSoft}
            stroke={COLORS.cyan}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Cara izquierda (amber) */}
          <polygon
            points={`${pTopL} ${pCenter} ${pBot} ${pBotL}`}
            fill={COLORS.amberSoft}
            stroke={COLORS.amber}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Cara derecha (violet) */}
          <polygon
            points={`${pCenter} ${pTopR} ${pBotR} ${pBot}`}
            fill={COLORS.violetSoft}
            stroke={COLORS.violet}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Aristas interiores punteadas (profundidad) */}
          <line x1={cx} y1={cy - s} x2={cx} y2={cy + s} stroke={COLORS.glassSpecular} strokeWidth="1" opacity="0.55" />

          {/* Volumen escrito en la cara derecha */}
          <text
            x={cx + dx * 0.5}
            y={cy + 8}
            textAnchor="middle"
            fill={COLORS.textPrimary}
            fontSize="13"
            fontWeight="800"
            className="font-mono-num"
          >
            V =
          </text>
          <text
            x={cx + dx * 0.5}
            y={cy + 25}
            textAnchor="middle"
            fill={COLORS.violet}
            fontSize="12"
            fontWeight="800"
            className="font-mono-num"
          >
            {formatNum(data.input)}
          </text>

          {/* Etiqueta de lado ∛n en la arista superior e izquierda */}
          <text
            x={cx - dx - 10}
            y={cy + 4}
            textAnchor="end"
            fill={COLORS.emerald}
            fontSize="13.5"
            fontWeight="800"
            className="font-mono-num"
          >
            L = {displayVal}
          </text>
          <text
            x={cx + dx / 2 + 12}
            y={cy - s + 16}
            fill={COLORS.cyan}
            fontSize="12.5"
            fontWeight="700"
            className="font-mono-num"
          >
            ∛n
          </text>

          {/* Badge perfecto o aproximado bajo el cubo */}
          <g transform={`translate(${cx - 86}, ${cy + s + 34})`}>
            <rect
              width={172}
              height={30}
              rx="15"
              fill={data.isExact ? COLORS.emeraldSoft : COLORS.amberSoft}
              stroke={data.isExact ? COLORS.emerald : COLORS.amber}
              strokeWidth="1.6"
            />
            <text
              x={86}
              y={19.5}
              textAnchor="middle"
              fill={data.isExact ? COLORS.emerald : COLORS.amber}
              fontSize="11.5"
              fontWeight="800"
            >
              {data.isExact ? '✓ ¡Cubo perfecto!' : '≈ Aprox. Newton-Raphson'}
            </text>
          </g>
        </g>

        {/* Panel derecho: separación visual en grupo de miles + dígito espejo */}
        <g transform="translate(322, 54)">
          <rect width={362} height={260} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />
          <text x={20} y={26} fill={COLORS.textMuted} fontSize="10.5" fontWeight="700">
            SEPARACIÓN DE GRUPOS DE 3 CIFRAS
          </text>

          {/* Bloque visual: Grupo izquierdo (decena) | Últimas 3 cifras */}
          <g transform="translate(20, 42)">
            <rect
              width={148}
              height={54}
              rx="12"
              fill={COLORS.cyanSoft}
              stroke={COLORS.cyan}
              strokeWidth={showTens ? 2.1 : 1.3}
            />
            <text x={74} y={18} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              GRUPO MILES (DECENA)
            </text>
            <text x={74} y={42} textAnchor="middle" fill={COLORS.cyan} fontSize="22" fontWeight="800" className="font-mono-num">
              {formatNum(data.millionsOrThousandsGroup)}
            </text>

            <line x1={160} y1={6} x2={160} y2={48} stroke={COLORS.borderStrong} strokeWidth="2.5" strokeLinecap="round" />

            <rect
              x={172}
              width={150}
              height={54}
              rx="12"
              fill={COLORS.amberSoft}
              stroke={COLORS.amber}
              strokeWidth={showUnitMap ? 2.1 : 1.3}
            />
            <text x={247} y={18} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              ÚLTIMAS 3 CIFRAS
            </text>
            <text x={247} y={42} textAnchor="middle" fill={COLORS.textPrimary} fontSize="22" fontWeight="800" className="font-mono-num">
              {lastThree.slice(0, 2)}
              <tspan fill={COLORS.amber}>{lastThree.slice(2)}</tspan>
            </text>
          </g>

          {/* Mapeo espejo de unidad: 2↔8, 3↔7 */}
          <g transform="translate(20, 112)" style={{ opacity: showUnitMap ? 1 : 0.3, transition: 'opacity 300ms ease' }}>
            <rect width={322} height={44} rx="11" fill={COLORS.bgSurfaceStrong} stroke={COLORS.amber} strokeWidth="1.4" />
            <text x={14} y={27} fill={COLORS.textPrimary} fontSize="13" fontWeight="700" className="font-mono-num">
              Unidad: {data.lastDigit} → {data.mappedLastDigit}
            </text>
            <text x={308} y={27} textAnchor="end" fill={COLORS.amber} fontSize="10.5" fontWeight="700">
              {isMirror ? 'Espejo 2↔8, 3↔7' : 'Se conserva igual'}
            </text>
          </g>

          {/* Decena por cubo inferior más cercano */}
          <g transform="translate(20, 166)" style={{ opacity: showTens ? 1 : 0.3, transition: 'opacity 300ms ease' }}>
            <rect width={322} height={38} rx="11" fill={COLORS.bgSurfaceStrong} stroke={COLORS.cyan} strokeWidth="1.4" />
            <text x={14} y={24} fill={COLORS.textPrimary} fontSize="12.5" fontWeight="700" className="font-mono-num">
              Decena: {data.tensDigit}³ = {formatNum(data.tensDigit ** 3)} ≤ {formatNum(data.millionsOrThousandsGroup)}
            </text>
          </g>

          {/* Resultado final */}
          <g transform="translate(20, 212)" style={{ opacity: showFinal ? 1 : 0.38, transition: 'opacity 320ms ease' }}>
            <rect width={322} height={36} rx="11" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.8" />
            <text x={161} y={23} textAnchor="middle" fill={COLORS.emerald} fontSize="14.5" fontWeight="800" className="font-mono-num">
              {data.isExact
                ? `Raíz exacta = ${formatNum(data.exactResult)}`
                : `Est. ${formatNum(data.estimate)} · Refinada ≈ ${formatNum(data.newtonRefined, 3)}`}
            </text>
          </g>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Decena ({data.tensDigit})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Unidad espejo ({data.lastDigit}→{data.mappedLastDigit})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-violet)] bg-[var(--accent-violet-soft)]" />
          Volumen n ({formatNum(data.input)})
        </span>
      </div>
    </div>
  );
};
