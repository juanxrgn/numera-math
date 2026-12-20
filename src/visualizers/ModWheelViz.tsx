import React from 'react';
import type { ModWheelData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  type VisualizerCommonProps,
} from './vizHelpers';

export const ModWheelViz: React.FC<VisualizerCommonProps<ModWheelData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 352;

  const cx = 192;
  const cy = 148;
  const R = 92;

  const showProductRoots = activeStep >= 1 || totalSteps <= 1;
  const showVerify = activeStep >= 2 || totalSteps <= 2;

  const getNodePos = (val: number, radius = R) => {
    const mod = ((Math.round(val) % 9) + 9) % 9;
    const angle = -Math.PI / 2 + (mod / 9) * Math.PI * 2;
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  };

  const pA = getNodePos(data.rootA, R);
  const pB = getNodePos(data.rootB, R);
  const pProdRoots = getNodePos(data.rootProductOfRoots, R);
  const pActual = getNodePos(data.rootActualProduct, R);

  const checks = data.divisibilityChecks.slice(0, 8);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Rueda modular de 9 para comprobar ${problemText ?? `${data.a} × ${data.b} = ${data.product}`}: raíz digital ${data.rootActualProduct}, verificación ${data.matches ? 'exacta' : 'no coincide'}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Prueba del nueve (Mód 9) y divisibilidad
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={data.matches ? COLORS.emerald : COLORS.rose} fontSize="13" fontWeight="700" className="font-mono-num">
          {data.matches ? '✓ Raíz digital coincide' : '✕ Discrepancia detectada'}
        </text>

        {/* Rueda circular modular 0..8 */}
        <g>
          {/* Anillo base translúcido */}
          <circle
            cx={cx}
            cy={cy}
            r={R}
            fill={COLORS.bgElevated}
            stroke={COLORS.borderStrong}
            strokeWidth="2"
          />
          <circle
            cx={cx}
            cy={cy}
            r={R - 26}
            fill="none"
            stroke={COLORS.borderSubtle}
            strokeWidth="1"
            strokeDasharray="3 4"
          />

          {/* Cuerdas conectando raíces de factores hacia la raíz del producto */}
          {showProductRoots && (
            <g>
              <line x1={pA.x} y1={pA.y} x2={pProdRoots.x} y2={pProdRoots.y} stroke={COLORS.cyan} strokeWidth="1.8" strokeOpacity="0.65" strokeDasharray="4 3" />
              <line x1={pB.x} y1={pB.y} x2={pProdRoots.x} y2={pProdRoots.y} stroke={COLORS.amber} strokeWidth="1.8" strokeOpacity="0.65" strokeDasharray="4 3" />
            </g>
          )}

          {/* Centro de la rueda */}
          <text x={cx} y={cy - 8} textAnchor="middle" fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            MÓDULO
          </text>
          <text x={cx} y={cy + 14} textAnchor="middle" fill={COLORS.textPrimary} fontSize="24" fontWeight="800" className="font-mono-num">
            9
          </text>

          {/* 9 nodos del reloj modular */}
          {Array.from({ length: 9 }, (_, i) => {
            const pos = getNodePos(i, R);
            const isA = data.rootA === i;
            const isB = data.rootB === i;
            const isPR = showProductRoots && data.rootProductOfRoots === i;
            const isAct = showVerify && data.rootActualProduct === i;

            const ringColor = isAct
              ? data.matches
                ? COLORS.emerald
                : COLORS.rose
              : isPR
              ? COLORS.violet
              : isA
              ? COLORS.cyan
              : isB
              ? COLORS.amber
              : COLORS.borderStrong;

            const fill = isAct
              ? data.matches
                ? COLORS.emeraldSoft
                : COLORS.roseSoft
              : isPR
              ? COLORS.violetSoft
              : isA
              ? COLORS.cyanSoft
              : isB
              ? COLORS.amberSoft
              : COLORS.bgSurfaceStrong;

            return (
              <g key={`mod-${i}`}>
                {isPR && isAct && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={22}
                    fill="none"
                    stroke={COLORS.emerald}
                    strokeWidth="2"
                    strokeDasharray="3 2"
                    className="anim-pop"
                  />
                )}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={16}
                  fill={fill}
                  stroke={ringColor}
                  strokeWidth={isA || isB || isPR || isAct ? 2.5 : 1.2}
                />
                <text
                  x={pos.x}
                  y={pos.y + 5}
                  textAnchor="middle"
                  fill={isA || isB || isPR || isAct ? COLORS.textPrimary : COLORS.textSecondary}
                  fontSize="13.5"
                  fontWeight="800"
                  className="font-mono-num"
                >
                  {i}
                </text>
              </g>
            );
          })}

          {/* Etiquetas pequeñas en los marcadores si no chocan */}
          <circle cx={pA.x} cy={pA.y} r="3" fill={COLORS.cyan} transform="translate(14,-14)" />
          <circle cx={pB.x} cy={pB.y} r="3" fill={COLORS.amber} transform="translate(-14,-14)" />
          {showVerify && (
            <circle cx={pActual.x} cy={pActual.y} r="3.5" fill={data.matches ? COLORS.emerald : COLORS.rose} transform="translate(0,22)" />
          )}
        </g>

        {/* Panel derecho: verificación de raíz digital */}
        <g transform="translate(342, 54)">
          <rect width={342} height={184} rx="16" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />
          <text x={18} y={24} fill={COLORS.textMuted} fontSize="10.5" fontWeight="700">
            VERIFICACIÓN RÁPIDA (MÓD 9)
          </text>

          <g transform="translate(18, 36)">
            <rect width={148} height={38} rx="9" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.3" />
            <text x={10} y={16} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              dr({formatNum(data.a)})
            </text>
            <text x={136} y={28} textAnchor="end" fill={COLORS.cyan} fontSize="16" fontWeight="800" className="font-mono-num">
              {data.rootA}
            </text>
          </g>

          <g transform="translate(176, 36)">
            <rect width={148} height={38} rx="9" fill={COLORS.amberSoft} stroke={COLORS.amber} strokeWidth="1.3" />
            <text x={10} y={16} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              dr({formatNum(data.b)})
            </text>
            <text x={136} y={28} textAnchor="end" fill={COLORS.amber} fontSize="16" fontWeight="800" className="font-mono-num">
              {data.rootB}
            </text>
          </g>

          <g transform="translate(18, 84)" style={{ opacity: showProductRoots ? 1 : 0.3, transition: 'opacity 280ms ease' }}>
            <rect width={306} height={38} rx="9" fill={COLORS.violetSoft} stroke={COLORS.violet} strokeWidth="1.3" />
            <text x={12} y={24} fill={COLORS.textPrimary} fontSize="12.5" fontWeight="700" className="font-mono-num">
              ({data.rootA} × {data.rootB}) mód 9 = {data.rootProductOfRoots}
            </text>
          </g>

          <g transform="translate(18, 132)" style={{ opacity: showVerify ? 1 : 0.35, transition: 'opacity 280ms ease' }}>
            <rect
              width={306}
              height={40}
              rx="10"
              fill={data.matches ? COLORS.emeraldSoft : COLORS.roseSoft}
              stroke={data.matches ? COLORS.emerald : COLORS.rose}
              strokeWidth="1.8"
            />
            <text
              x={153}
              y={25}
              textAnchor="middle"
              fill={data.matches ? COLORS.emerald : COLORS.rose}
              fontSize="13.5"
              fontWeight="800"
              className="font-mono-num"
            >
              dr({formatNum(data.product)}) = {data.rootActualProduct} {data.matches ? '✓ EXACTO' : '✕ REVISAR'}
            </text>
          </g>
        </g>

        {/* Matriz inferior compacta de divisibilidad (÷2, ÷3, ÷4, ÷5, ÷6, ÷8, ÷9, ÷11) */}
        <g transform="translate(36, 256)">
          <text x={0} y={10} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            CRITERIOS DE DIVISIBILIDAD DEL RESULTADO ({formatNum(data.product)})
          </text>
          {checks.map((chk, idx) => {
            const gap = 8;
            const totalW = W - 72;
            const cols = Math.max(checks.length, 1);
            const tileW = (totalW - gap * (cols - 1)) / cols;
            const tx = idx * (tileW + gap);
            const isOk = chk.divisible;
            return (
              <g key={`div-${chk.divisor}`} transform={`translate(${tx}, 18)`}>
                <rect
                  width={tileW}
                  height={58}
                  rx="11"
                  fill={isOk ? COLORS.emeraldSoft : COLORS.bgElevated}
                  stroke={isOk ? COLORS.emerald : COLORS.borderSubtle}
                  strokeWidth={isOk ? 1.8 : 1}
                />
                <text
                  x={tileW / 2}
                  y={25}
                  textAnchor="middle"
                  fill={isOk ? COLORS.emerald : COLORS.textSecondary}
                  fontSize="15"
                  fontWeight="800"
                  className="font-mono-num"
                >
                  ÷{chk.divisor}
                </text>
                <text
                  x={tileW / 2}
                  y={45}
                  textAnchor="middle"
                  fill={isOk ? COLORS.emerald : COLORS.textMuted}
                  fontSize="11"
                  fontWeight="800"
                >
                  {isOk ? '✓ Sí' : '— No'}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-cyan)]" />
          Raíz de a ({data.rootA})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-amber)]" />
          Raíz de b ({data.rootB})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-violet)]" />
          (a·b) mód 9 ({data.rootProductOfRoots})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-emerald)]" />
          Raíz del resultado ({data.rootActualProduct})
        </span>
      </div>
    </div>
  );
};
