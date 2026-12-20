import React from 'react';
import type { EquationBalanceData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  formatSigned,
  type VisualizerCommonProps,
} from './vizHelpers';

function formatSideExpr(xCoeff: number, cVal: number): string {
  const parts: string[] = [];
  if (xCoeff !== 0) {
    if (xCoeff === 1) parts.push('x');
    else if (xCoeff === -1) parts.push('−x');
    else parts.push(`${formatNum(xCoeff)}x`);
  }
  if (cVal !== 0 || parts.length === 0) {
    if (parts.length === 0) {
      parts.push(cVal < 0 ? `−${formatNum(Math.abs(cVal))}` : formatNum(cVal));
    } else {
      parts.push(cVal > 0 ? `+ ${formatNum(cVal)}` : `− ${formatNum(Math.abs(cVal))}`);
    }
  }
  return parts.join(' ');
}

interface PanItemsProps {
  xCoeff: number;
  cVal: number;
  centerX: number;
  baseY: number;
}

const PanItems: React.FC<PanItemsProps> = ({ xCoeff, cVal, centerX, baseY }) => {
  const items: React.ReactNode[] = [];
  const xBlocks = Math.abs(xCoeff) <= 5 ? Math.abs(xCoeff) : 1;
  const hasX = xCoeff !== 0;
  const hasConst = cVal !== 0;
  const isGroupedX = Math.abs(xCoeff) > 5;

  const chipW = isGroupedX ? 60 : 32;
  const gap = 5;
  const totalXW = hasX ? xBlocks * chipW + Math.max(0, xBlocks - 1) * gap : 0;
  const constW = hasConst ? Math.max(46, formatNum(Math.abs(cVal)).length * 9 + 20) : 0;
  const sep = hasX && hasConst ? 12 : 0;
  const totalW = totalXW + sep + constW;

  let curX = centerX - totalW / 2;

  if (hasX) {
    const isNegX = xCoeff < 0;
    const fill = isNegX ? COLORS.roseSoft : COLORS.cyanSoft;
    const stroke = isNegX ? COLORS.rose : COLORS.cyan;
    const txtColor = isNegX ? COLORS.rose : COLORS.cyan;

    for (let i = 0; i < xBlocks; i++) {
      const label = isGroupedX
        ? `${xCoeff < 0 ? '−' : ''}${formatNum(Math.abs(xCoeff))}x`
        : isNegX
        ? '−x'
        : 'x';
      items.push(
        <g key={`x-${i}`} className="anim-pop">
          <rect
            x={curX}
            y={baseY - 34}
            width={chipW}
            height={32}
            rx="8"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.9"
          />
          <text
            x={curX + chipW / 2}
            y={baseY - 13}
            textAnchor="middle"
            fill={txtColor}
            fontSize={isGroupedX ? 12.5 : 14}
            fontWeight="800"
            className="font-mono-num"
          >
            {label}
          </text>
        </g>
      );
      curX += chipW + gap;
    }
    curX += sep - gap;
  }

  if (hasConst) {
    const isNegC = cVal < 0;
    const fill = isNegC ? COLORS.roseSoft : COLORS.amberSoft;
    const stroke = isNegC ? COLORS.rose : COLORS.amber;
    const txtColor = isNegC ? COLORS.rose : COLORS.amber;
    items.push(
      <g key="const" className="anim-pop">
        <rect
          x={curX}
          y={baseY - 29}
          width={constW}
          height={27}
          rx="13.5"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.8"
        />
        <text
          x={curX + constW / 2}
          y={baseY - 11}
          textAnchor="middle"
          fill={txtColor}
          fontSize="12.5"
          fontWeight="800"
          className="font-mono-num"
        >
          {isNegC ? formatSigned(cVal) : formatNum(cVal)}
        </text>
      </g>
    );
  }

  if (!hasX && !hasConst) {
    items.push(
      <text
        key="zero"
        x={centerX}
        y={baseY - 12}
        textAnchor="middle"
        fill={COLORS.textMuted}
        fontSize="15"
        fontWeight="700"
        className="font-mono-num"
      >
        0
      </text>
    );
  }

  return <g>{items}</g>;
};

export const EquationBalanceViz: React.FC<VisualizerCommonProps<EquationBalanceData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 340;

  const stages = data.stages.length > 0
    ? data.stages
    : [
        {
          label: 'Ecuación inicial',
          leftX: data.a,
          leftConst: data.b,
          rightX: data.c,
          rightConst: data.d,
          actionText: 'Despeja x manteniendo el equilibrio',
          stepIndex: 0,
        },
      ];

  const clampedIdx = Math.min(Math.max(activeStep, 0), stages.length - 1);
  const stage = stages[clampedIdx];
  const isFinal = clampedIdx === stages.length - 1 || activeStep >= totalSteps - 1;

  // Inclinación sutil en paso inicial para dramatizar el equilibrio; 0° en todos los demás
  const tiltDeg = clampedIdx === 0 && stages.length > 1 ? -2.2 : 0;

  const pivotX = W / 2;
  const pivotY = 178;
  const beamHalf = 192;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Balanza algebraica para ${problemText ?? `${formatSideExpr(data.a, data.b)} = ${formatSideExpr(data.c, data.d)}`}: solución x = ${data.solutionText}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Balanza de ecuaciones: misma operación en ambos lados
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13.5" fontWeight="800" className="font-mono-num">
          {isFinal ? `✓ x = ${data.solutionText}` : stage.label}
        </text>

        {/* Píldora de ecuación actual */}
        <g transform={`translate(${W / 2 - 148}, 44)`}>
          <rect width={296} height={34} rx="17" fill={COLORS.bgSurfaceStrong} stroke={COLORS.cyan} strokeWidth="1.5" />
          <text
            x={148}
            y={22}
            textAnchor="middle"
            fill={COLORS.textPrimary}
            fontSize="14.5"
            fontWeight="800"
            className="font-mono-num"
          >
            {formatSideExpr(stage.leftX, stage.leftConst)}  =  {formatSideExpr(stage.rightX, stage.rightConst)}
          </text>
        </g>

        {/* Soporte central / pedestal de la balanza */}
        <g>
          <polygon
            points={`${pivotX - 24},246 ${pivotX + 24},246 ${pivotX},178`}
            fill={COLORS.bgElevated}
            stroke={COLORS.borderStrong}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect
            x={pivotX - 68}
            y={246}
            width={136}
            height={12}
            rx="6"
            fill={COLORS.bgSurfaceStrong}
            stroke={COLORS.borderStrong}
            strokeWidth="1.4"
          />
        </g>

        {/* Brazo giratorio simétrico con platillos */}
        <g
          transform={`rotate(${tiltDeg} ${pivotX} ${pivotY})`}
          style={{ transition: 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        >
          {/* Viga horizontal */}
          <line
            x1={pivotX - beamHalf}
            y1={pivotY}
            x2={pivotX + beamHalf}
            y2={pivotY}
            stroke={COLORS.slate}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx={pivotX} cy={pivotY} r="8" fill={COLORS.bgSurfaceStrong} stroke={isFinal ? COLORS.emerald : COLORS.cyan} strokeWidth="2.6" />

          {/* Platillo izquierdo */}
          <g>
            <line x1={pivotX - beamHalf} y1={pivotY} x2={pivotX - beamHalf - 56} y2={pivotY - 12} stroke={COLORS.borderStrong} strokeWidth="1.6" />
            <line x1={pivotX - beamHalf} y1={pivotY} x2={pivotX - beamHalf + 56} y2={pivotY - 12} stroke={COLORS.borderStrong} strokeWidth="1.6" />
            <path
              d={`M ${pivotX - beamHalf - 86} ${pivotY - 12} H ${pivotX - beamHalf + 86} Q ${pivotX - beamHalf} ${pivotY + 6} ${pivotX - beamHalf - 86} ${pivotY - 12} Z`}
              fill={COLORS.bgSurfaceStrong}
              stroke={COLORS.borderStrong}
              strokeWidth="1.8"
            />
            <PanItems
              xCoeff={stage.leftX}
              cVal={stage.leftConst}
              centerX={pivotX - beamHalf}
              baseY={pivotY - 14}
            />
          </g>

          {/* Platillo derecho */}
          <g>
            <line x1={pivotX + beamHalf} y1={pivotY} x2={pivotX + beamHalf - 56} y2={pivotY - 12} stroke={COLORS.borderStrong} strokeWidth="1.6" />
            <line x1={pivotX + beamHalf} y1={pivotY} x2={pivotX + beamHalf + 56} y2={pivotY - 12} stroke={COLORS.borderStrong} strokeWidth="1.6" />
            <path
              d={`M ${pivotX + beamHalf - 86} ${pivotY - 12} H ${pivotX + beamHalf + 86} Q ${pivotX + beamHalf} ${pivotY + 6} ${pivotX + beamHalf - 86} ${pivotY - 12} Z`}
              fill={COLORS.bgSurfaceStrong}
              stroke={COLORS.borderStrong}
              strokeWidth="1.8"
            />
            <PanItems
              xCoeff={stage.rightX}
              cVal={stage.rightConst}
              centerX={pivotX + beamHalf}
              baseY={pivotY - 14}
            />
          </g>
        </g>

        {/* Tarjeta inferior con acción del paso y progreso */}
        <g transform="translate(36, 274)">
          <rect
            width={648}
            height={52}
            rx="14"
            fill={isFinal ? COLORS.emeraldSoft : COLORS.bgElevated}
            stroke={isFinal ? COLORS.emerald : COLORS.borderSubtle}
            strokeWidth={isFinal ? 1.8 : 1.2}
          />
          <text x={20} y={22} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            PASO {clampedIdx + 1} DE {stages.length} · {stage.label.toUpperCase()}
          </text>
          <text x={20} y={40} fill={COLORS.textPrimary} fontSize="13" fontWeight="700">
            {stage.actionText}
          </text>

          <rect x={498} y={10} width={136} height={32} rx="10" fill={COLORS.bgSurfaceStrong} stroke={COLORS.emerald} strokeWidth="1.5" />
          <text x={566} y={31} textAnchor="middle" fill={COLORS.emerald} fontSize="14" fontWeight="800" className="font-mono-num">
            x = {data.solutionText}
          </text>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Incógnita x positiva
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Constante positiva
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-rose)] bg-[var(--accent-rose-soft)]" />
          Término negativo
        </span>
      </div>
    </div>
  );
};
