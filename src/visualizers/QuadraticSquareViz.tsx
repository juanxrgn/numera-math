import React from 'react';
import type { QuadraticSquareData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  formatSigned,
  type VisualizerCommonProps,
} from './vizHelpers';

export const QuadraticSquareViz: React.FC<VisualizerCommonProps<QuadraticSquareData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 352;

  const showSplit = activeStep >= 1 || totalSteps <= 1;
  const showCorner = activeStep >= 2 || totalSteps <= 2;

  const absHalf = Math.abs(data.halfB);
  const halfLabel = absHalf === 0 ? '0' : formatNum(absHalf, 2);

  // Geometría del cuadrado grande (x + |b/2|)²
  const sqX = 94;
  const sqY = 74;
  const sideX = 148;
  const sideHalf = absHalf === 0 ? 0 : Math.min(82, Math.max(46, Math.round(48 + Math.min(absHalf, 8) * 4)));
  const totalSide = sideX + sideHalf;

  const bTermStr = data.b === 0 ? '' : data.b > 0 ? ` + ${formatNum(data.b, 2)}x` : ` − ${formatNum(Math.abs(data.b), 2)}x`;
  const cTermStr = data.c === 0 ? '' : data.c > 0 ? ` + ${formatNum(data.c, 2)}` : ` − ${formatNum(Math.abs(data.c), 2)}`;
  const eqInitial = `x²${bTermStr}${cTermStr} = 0`;
  const eqCompleted = `(x ${data.halfB >= 0 ? '+' : '−'} ${halfLabel})² = ${formatNum(data.rhsAfterComplete, 2)}`;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Completar el cuadrado para ${problemText ?? eqInitial}: ${eqCompleted}${data.hasRealRoots ? `, raíces ${formatNum(data.root1 ?? 0, 2)} y ${formatNum(data.root2 ?? 0, 2)}` : ', sin raíces reales'}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Completar el cuadrado: geometría de la ecuación cuadrática
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={data.hasRealRoots ? COLORS.emerald : COLORS.rose} fontSize="13" fontWeight="800" className="font-mono-num">
          {data.hasRealRoots ? `Δ = ${formatNum(data.discriminant, 2)} ≥ 0` : `Δ = ${formatNum(data.discriminant, 2)} < 0`}
        </text>

        {/* Etiquetas de lado superior */}
        <text x={sqX + sideX / 2} y={sqY - 12} textAnchor="middle" fill={COLORS.cyan} fontSize="12.5" fontWeight="800" className="font-mono-num">
          x
        </text>
        {showSplit && sideHalf > 0 && (
          <text x={sqX + sideX + sideHalf / 2} y={sqY - 12} textAnchor="middle" fill={COLORS.amber} fontSize="11.5" fontWeight="800" className="font-mono-num">
            {halfLabel}
          </text>
        )}

        {/* Etiquetas de lado izquierdo */}
        <text x={sqX - 14} y={sqY + sideX / 2 + 4} textAnchor="end" fill={COLORS.cyan} fontSize="12.5" fontWeight="800" className="font-mono-num">
          x
        </text>
        {showSplit && sideHalf > 0 && (
          <text x={sqX - 14} y={sqY + sideX + sideHalf / 2 + 4} textAnchor="end" fill={COLORS.amber} fontSize="11.5" fontWeight="800" className="font-mono-num">
            {halfLabel}
          </text>
        )}

        {/* Bloque principal x² */}
        <rect
          x={sqX}
          y={sqY}
          width={sideX}
          height={sideX}
          rx="10"
          fill={COLORS.cyanSoft}
          stroke={COLORS.cyan}
          strokeWidth="2.1"
        />
        <text x={sqX + sideX / 2} y={sqY + sideX / 2 + 6} textAnchor="middle" fill={COLORS.cyan} fontSize="22" fontWeight="800" className="font-mono-num">
          x²
        </text>

        {/* Dos rectángulos (b/2)·x */}
        {showSplit && sideHalf > 0 && (
          <g style={{ transition: 'opacity 300ms ease' }}>
            {/* Rectángulo derecho */}
            <rect
              x={sqX + sideX + 4}
              y={sqY}
              width={sideHalf}
              height={sideX}
              rx="8"
              fill={COLORS.amberSoft}
              stroke={COLORS.amber}
              strokeWidth="1.8"
            />
            <text
              x={sqX + sideX + 4 + sideHalf / 2}
              y={sqY + sideX / 2 + 4}
              textAnchor="middle"
              fill={COLORS.amber}
              fontSize="12"
              fontWeight="800"
              className="font-mono-num"
            >
              {halfLabel}x
            </text>

            {/* Rectángulo inferior */}
            <rect
              x={sqX}
              y={sqY + sideX + 4}
              width={sideX}
              height={sideHalf}
              rx="8"
              fill={COLORS.amberSoft}
              stroke={COLORS.amber}
              strokeWidth="1.8"
            />
            <text
              x={sqX + sideX / 2}
              y={sqY + sideX + 4 + sideHalf / 2 + 4}
              textAnchor="middle"
              fill={COLORS.amber}
              fontSize="12"
              fontWeight="800"
              className="font-mono-num"
            >
              {halfLabel}x
            </text>
          </g>
        )}

        {/* Esquina añadida (b/2)² */}
        {sideHalf > 0 && (
          <g style={{ opacity: showCorner ? 1 : 0.25, transition: 'opacity 320ms ease' }}>
            <rect
              x={sqX + sideX + 4}
              y={sqY + sideX + 4}
              width={sideHalf}
              height={sideHalf}
              rx="8"
              fill={COLORS.emeraldSoft}
              stroke={COLORS.emerald}
              strokeWidth="2.1"
              strokeDasharray={showCorner ? undefined : '5 4'}
            />
            <text
              x={sqX + sideX + 4 + sideHalf / 2}
              y={sqY + sideX + 4 + sideHalf / 2 + 4}
              textAnchor="middle"
              fill={COLORS.emerald}
              fontSize="12"
              fontWeight="800"
              className="font-mono-num"
            >
              +{formatNum(data.halfBSquared, 2)}
            </text>
          </g>
        )}

        {/* Nota geométrica debajo del diagrama */}
        <text
          x={sqX + totalSide / 2}
          y={sqY + totalSide + 24}
          textAnchor="middle"
          fill={COLORS.textMuted}
          fontSize="10.5"
          fontWeight="600"
        >
          Área total = (x {data.halfB >= 0 ? '+' : '−'} {halfLabel})² · esquina añadida = (b/2)² = {formatNum(data.halfBSquared, 2)}
        </text>

        {/* Panel derecho con la ecuación transformada y raíces */}
        <g transform="translate(368, 56)">
          <rect width={316} height={264} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

          <text x={20} y={25} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            TRANSFORMACIÓN ALGEBRAICA
          </text>

          {/* Paso 1: ecuación original */}
          <rect x={18} y={36} width={280} height={42} rx="11" fill={COLORS.bgSurfaceStrong} stroke={COLORS.borderStrong} />
          <text x={30} y={53} fill={COLORS.textMuted} fontSize="9" fontWeight="700">
            1. ORIGINAL
          </text>
          <text x={286} y={63} textAnchor="end" fill={COLORS.textPrimary} fontSize="13.5" fontWeight="800" className="font-mono-num">
            {eqInitial}
          </text>

          {/* Paso 2: cuadrado perfecto */}
          <g style={{ opacity: showCorner ? 1 : 0.35, transition: 'opacity 300ms ease' }}>
            <rect x={18} y={88} width={280} height={54} rx="12" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.7" />
            <text x={30} y={107} fill={COLORS.textMuted} fontSize="9" fontWeight="700">
              2. CUADRADO COMPLETADO (SUMANDO {formatNum(data.halfBSquared, 2)})
            </text>
            <text x={158} y={130} textAnchor="middle" fill={COLORS.emerald} fontSize="15.5" fontWeight="800" className="font-mono-num">
              {eqCompleted}
            </text>
          </g>

          {/* Paso 3: raíces reales o aviso limpio */}
          <g style={{ opacity: showCorner ? 1 : 0.35, transition: 'opacity 320ms ease' }}>
            {data.hasRealRoots && data.root1 !== null && data.root2 !== null ? (
              <g>
                <text x={20} y={165} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
                  3. RAÍCES REALES
                </text>
                <rect x={18} y={174} width={134} height={70} rx="12" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.5" />
                <text x={85} y={196} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
                  x₁
                </text>
                <text x={85} y={226} textAnchor="middle" fill={COLORS.cyan} fontSize="20" fontWeight="800" className="font-mono-num">
                  {formatNum(data.root1, 3)}
                </text>

                <rect x={164} y={174} width={134} height={70} rx="12" fill={COLORS.amberSoft} stroke={COLORS.amber} strokeWidth="1.5" />
                <text x={231} y={196} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
                  x₂
                </text>
                <text x={231} y={226} textAnchor="middle" fill={COLORS.amber} fontSize="20" fontWeight="800" className="font-mono-num">
                  {formatNum(data.root2, 3)}
                </text>
              </g>
            ) : (
              <g>
                <rect x={18} y={160} width={280} height={84} rx="12" fill={COLORS.roseSoft} stroke={COLORS.rose} strokeWidth="1.6" />
                <text x={158} y={188} textAnchor="middle" fill={COLORS.rose} fontSize="13.5" fontWeight="800">
                  Sin raíces reales (Δ &lt; 0)
                </text>
                <text x={158} y={210} textAnchor="middle" fill={COLORS.textSecondary} fontSize="10.5" fontWeight="600">
                  Un cuadrado real nunca es negativo ({formatNum(data.rhsAfterComplete, 2)} &lt; 0).
                </text>
                <text x={158} y={228} textAnchor="middle" fill={COLORS.textMuted} fontSize="10" className="font-mono-num">
                  Soluciones complejas: {formatSigned(-data.halfB, 2)} ± {formatNum(Math.sqrt(Math.abs(data.rhsAfterComplete)), 2)}i
                </text>
              </g>
            )}
          </g>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Cuadrado x²
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Dos rectángulos (b/2)·x
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Esquina añadida (b/2)²
        </span>
      </div>
    </div>
  );
};
