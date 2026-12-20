import React, { useId } from 'react';
import type { NearBaseCrossData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  formatSigned,
  sanitizeSvgId,
  type VisualizerCommonProps,
} from './vizHelpers';

export const NearBaseCrossViz: React.FC<VisualizerCommonProps<NearBaseCrossData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId);

  const W = 720;
  const H = 345;

  const showDeficits = activeStep >= 1 || totalSteps <= 1;
  const showCross = activeStep >= 2 || totalSteps <= 2;
  const showFinal = activeStep >= Math.max(totalSteps - 1, 3) || totalSteps <= 2;

  const needsAdjustment = data.crossLeft !== data.leftAdjusted;
  const defAColor = data.deficitA < 0 ? COLORS.rose : data.deficitA > 0 ? COLORS.emerald : COLORS.slate;
  const defBColor = data.deficitB < 0 ? COLORS.rose : data.deficitB > 0 ? COLORS.emerald : COLORS.slate;
  const defASoft = data.deficitA < 0 ? COLORS.roseSoft : data.deficitA > 0 ? COLORS.emeraldSoft : COLORS.bgElevated;
  const defBSoft = data.deficitB < 0 ? COLORS.roseSoft : data.deficitB > 0 ? COLORS.emeraldSoft : COLORS.bgElevated;

  const rightProdSigned =
    data.rightProduct < 0 ? `−${formatNum(Math.abs(data.rightProduct))}` : `+${formatNum(data.rightProduct)}`;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Diagrama Védico Nikhilam para ${problemText ?? `${data.a} × ${data.b}`} con base ${formatNum(data.base)}, resultado ${formatNum(data.total)}`}
      >
        <defs>
          <marker id={`nb-arr-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.cyan} />
          </marker>
          <marker id={`nb-arr-v-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.amber} />
          </marker>
        </defs>

        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Nikhilam Védico: cercanía a una base redonda
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13" fontWeight="700" className="font-mono-num">
          {formatNum(data.a)} × {formatNum(data.b)} = {formatNum(data.total)}
        </text>

        {/* Píldora superior de Base */}
        <g transform={`translate(${W / 2 - 96}, 46)`}>
          <rect
            width={192}
            height={34}
            rx="17"
            fill={COLORS.violetSoft}
            stroke={COLORS.violet}
            strokeWidth="1.6"
          />
          <text
            x={96}
            y={22}
            textAnchor="middle"
            fill={COLORS.violet}
            fontSize="13.5"
            fontWeight="800"
            className="font-mono-num"
          >
            Base = {formatNum(data.base)}
          </text>
        </g>

        {/* Panel central estilo tabla Nikhilam */}
        <g transform="translate(86, 98)">
          <rect
            width={548}
            height={176}
            rx="20"
            fill={COLORS.bgElevated}
            stroke={COLORS.borderStrong}
            strokeWidth="1.4"
          />

          {/* Títulos de columnas */}
          <text x={115} y={26} textAnchor="middle" fill={COLORS.textMuted} fontSize="10.5" fontWeight="700">
            OPERANDOS
          </text>
          <text x={305} y={26} textAnchor="middle" fill={COLORS.textMuted} fontSize="10.5" fontWeight="700">
            DESVIACIÓN (x − base)
          </text>
          <text x={468} y={26} textAnchor="middle" fill={COLORS.textMuted} fontSize="10.5" fontWeight="700">
            NOTAS
          </text>

          {/* Operando A */}
          <rect x={42} y={40} width={146} height={42} rx="11" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.8" />
          <text x={115} y={67} textAnchor="middle" fill={COLORS.textPrimary} fontSize="22" fontWeight="800" className="font-mono-num">
            {formatNum(data.a)}
          </text>

          {/* Operando B */}
          <rect x={42} y={108} width={146} height={42} rx="11" fill={COLORS.cyanSoft} stroke={COLORS.cyan} strokeWidth="1.8" />
          <text x={115} y={135} textAnchor="middle" fill={COLORS.textPrimary} fontSize="22" fontWeight="800" className="font-mono-num">
            {formatNum(data.b)}
          </text>

          {/* Flechas cruzadas mostrando suma en diagonal */}
          <g style={{ opacity: showCross ? 1 : 0.18, transition: 'opacity 320ms ease' }}>
            <line
              x1={194}
              y1={64}
              x2={236}
              y2={124}
              stroke={COLORS.cyan}
              strokeWidth="2.2"
              markerEnd={`url(#nb-arr-${uid})`}
              className={showCross ? 'anim-draw' : undefined}
            />
            <line
              x1={194}
              y1={124}
              x2={236}
              y2={64}
              stroke={COLORS.cyan}
              strokeWidth="1.8"
              strokeDasharray="4 3"
              opacity="0.7"
            />
          </g>

          {/* Déficit / Exceso A */}
          <g style={{ opacity: showDeficits ? 1 : 0.22, transition: 'opacity 300ms ease' }}>
            <rect x={242} y={40} width={126} height={42} rx="11" fill={defASoft} stroke={defAColor} strokeWidth="1.8" />
            <text x={305} y={67} textAnchor="middle" fill={defAColor} fontSize="20" fontWeight="800" className="font-mono-num">
              {formatSigned(data.deficitA)}
            </text>
          </g>

          {/* Déficit / Exceso B */}
          <g style={{ opacity: showDeficits ? 1 : 0.22, transition: 'opacity 300ms ease' }}>
            <rect x={242} y={108} width={126} height={42} rx="11" fill={defBSoft} stroke={defBColor} strokeWidth="1.8" />
            <text x={305} y={135} textAnchor="middle" fill={defBColor} fontSize="20" fontWeight="800" className="font-mono-num">
              {formatSigned(data.deficitB)}
            </text>
          </g>

          {/* Flecha vertical de multiplicación de desviaciones */}
          <g style={{ opacity: showCross ? 1 : 0.2, transition: 'opacity 320ms ease' }}>
            <line
              x1={378}
              y1={62}
              x2={378}
              y2={128}
              stroke={COLORS.amber}
              strokeWidth="2.2"
              markerEnd={`url(#nb-arr-v-${uid})`}
            />
          </g>

          {/* Tarjeta lateral derecha: fórmulas directas */}
          <g transform="translate(392, 42)" style={{ opacity: showCross ? 1 : 0.28, transition: 'opacity 300ms ease' }}>
            <rect width={142} height={46} rx="10" fill={COLORS.bgSurfaceStrong} stroke={COLORS.cyan} strokeWidth="1.3" />
            <text x={71} y={17} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              CRUZADO
            </text>
            <text x={71} y={35} textAnchor="middle" fill={COLORS.cyan} fontSize="11.5" fontWeight="800" className="font-mono-num">
              {formatNum(data.a)} {formatSigned(data.deficitB)} = {formatNum(data.crossLeft)}
            </text>
          </g>

          <g transform="translate(392, 102)" style={{ opacity: showCross ? 1 : 0.28, transition: 'opacity 300ms ease' }}>
            <rect width={142} height={46} rx="10" fill={COLORS.bgSurfaceStrong} stroke={COLORS.amber} strokeWidth="1.3" />
            <text x={71} y={17} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              PRODUCTO
            </text>
            <text x={71} y={35} textAnchor="middle" fill={COLORS.amber} fontSize="12.5" fontWeight="800" className="font-mono-num">
              {rightProdSigned}
            </text>
          </g>
        </g>

        {/* Resultado con barra vertical Nikhilam: leftAdjusted | rightPadded */}
        <g transform="translate(86, 286)" style={{ opacity: showFinal ? 1 : 0.35, transition: 'opacity 340ms ease' }}>
          <rect
            width={548}
            height={48}
            rx="14"
            fill={COLORS.emeraldSoft}
            stroke={COLORS.emerald}
            strokeWidth="1.8"
          />

          {/* Bloque izquierdo */}
          <text x={24} y={20} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            {needsAdjustment ? `IZQ. AJUSTADA (desde ${formatNum(data.crossLeft)})` : 'BLOQUE IZQUIERDO'}
          </text>
          <text x={24} y={38} fill={COLORS.cyan} fontSize="16" fontWeight="800" className="font-mono-num">
            {formatNum(data.leftAdjusted)}
          </text>

          {/* Barra vertical Nikhilam */}
          <line x1={184} y1={8} x2={184} y2={40} stroke={COLORS.emerald} strokeWidth="2.8" strokeLinecap="round" />

          {/* Bloque derecho con ceros de relleno */}
          <text x={200} y={20} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            DER. ({data.baseDigits} {data.baseDigits === 1 ? 'cifra' : 'cifras'})
          </text>
          <text x={200} y={38} fill={COLORS.amber} fontSize="16" fontWeight="800" className="font-mono-num">
            {data.rightPadded}
          </text>

          {/* Igual al total final */}
          <text x={324} y={31} textAnchor="middle" fill={COLORS.textMuted} fontSize="16" fontWeight="800">
            =
          </text>
          <text
            x={524}
            y={32}
            textAnchor="end"
            fill={COLORS.emerald}
            fontSize="22"
            fontWeight="800"
            className="font-mono-num"
          >
            {formatNum(data.total)}
          </text>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Suma cruzada (a + dB)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-rose)] bg-[var(--accent-rose-soft)]" />
          Déficit (−) / Exceso (+)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Producto dA × dB ({data.baseDigits} dígitos)
        </span>
      </div>
    </div>
  );
};
