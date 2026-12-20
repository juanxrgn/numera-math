import React, { useId } from 'react';
import type { NumberLineJumpData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  formatSigned,
  getStateOpacity,
  getStepAccent,
  getStepState,
  sanitizeSvgId,
  type VisualizerCommonProps,
} from './vizHelpers';

export const NumberLineJumpViz: React.FC<VisualizerCommonProps<NumberLineJumpData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId);

  const W = 720;
  const H = 295;
  const padX = 52;
  const lineW = W - padX * 2;

  if (data.variant === 'constant-shift') {
    const shift = data.shiftAmount ?? 0;
    const sMin = data.shiftedMinuend ?? data.originalMinuend + shift;
    const sSub = data.shiftedSubtrahend ?? data.originalSubtrahend + shift;

    const allVals = [data.originalSubtrahend, data.originalMinuend, sSub, sMin];
    const minVal = Math.min(...allVals);
    const maxVal = Math.max(...allVals);
    const span = Math.max(maxVal - minVal, 1);
    const domainMin = minVal - span * 0.1;
    const domainMax = maxVal + span * 0.1;
    const toX = (v: number) => padX + ((v - domainMin) / (domainMax - domainMin)) * lineW;

    const yOrig = 104;
    const yShift = 204;
    const showShift = activeStep >= 1 || totalSteps <= 1;

    const xO1 = toX(data.originalSubtrahend);
    const xO2 = toX(data.originalMinuend);
    const xS1 = toX(sSub);
    const xS2 = toX(sMin);

    return (
      <div className="w-full">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className={SVG_CLASS_NAME}
          role="img"
          aria-label={`Desplazamiento constante para ${problemText ?? `${data.originalMinuend} − ${data.originalSubtrahend}`}, resultado ${formatNum(data.result)}`}
        >
          <defs>
            <marker id={`shift-arr-${uid}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.amber} />
            </marker>
          </defs>

          <text x={padX} y={30} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
            Diferencia constante: desliza el calibre rígido
          </text>
          <text x={W - padX} y={30} textAnchor="end" fill={COLORS.amber} fontSize="12" fontWeight="700" className="font-mono-num">
            Desplazamiento: {formatSigned(shift)}
          </text>

          {/* Eje original */}
          <text x={padX} y={yOrig - 34} fill={COLORS.textMuted} fontSize="11" fontWeight="600">
            RESTA ORIGINAL
          </text>
          <line x1={padX} y1={yOrig} x2={W - padX} y2={yOrig} stroke={COLORS.borderStrong} strokeWidth="2" />

          {/* Calibre rígido original */}
          <g>
            <line x1={xO1} y1={yOrig - 14} x2={xO2} y2={yOrig - 14} stroke={COLORS.cyan} strokeWidth="4" strokeLinecap="round" />
            <rect
              x={(xO1 + xO2) / 2 - 44}
              y={yOrig - 38}
              width={88}
              height={22}
              rx="11"
              fill={COLORS.bgSurface}
              stroke={COLORS.cyan}
              strokeWidth="1.4"
            />
            <text
              x={(xO1 + xO2) / 2}
              y={yOrig - 23}
              textAnchor="middle"
              fill={COLORS.cyan}
              fontSize="11.5"
              fontWeight="700"
              className="font-mono-num"
            >
              d = {formatNum(data.result)}
            </text>
            <circle cx={xO1} cy={yOrig} r="6.5" fill={COLORS.violet} stroke={COLORS.bgSurface} strokeWidth="2" />
            <circle cx={xO2} cy={yOrig} r="6.5" fill={COLORS.cyan} stroke={COLORS.bgSurface} strokeWidth="2" />
            <text x={xO1} y={yOrig + 22} textAnchor="middle" fill={COLORS.textPrimary} fontSize="12.5" fontWeight="700" className="font-mono-num">
              {formatNum(data.originalSubtrahend)}
            </text>
            <text x={xO2} y={yOrig + 22} textAnchor="middle" fill={COLORS.textPrimary} fontSize="12.5" fontWeight="700" className="font-mono-num">
              {formatNum(data.originalMinuend)}
            </text>
          </g>

          {/* Guías de desplazamiento */}
          <g style={{ opacity: showShift ? 1 : 0.2, transition: 'opacity 320ms ease' }}>
            <line
              x1={xO1}
              y1={yOrig + 28}
              x2={xS1}
              y2={yShift - 18}
              stroke={COLORS.amber}
              strokeWidth="1.8"
              strokeDasharray="5 4"
              markerEnd={`url(#shift-arr-${uid})`}
            />
            <line
              x1={xO2}
              y1={yOrig + 28}
              x2={xS2}
              y2={yShift - 18}
              stroke={COLORS.amber}
              strokeWidth="1.8"
              strokeDasharray="5 4"
              markerEnd={`url(#shift-arr-${uid})`}
            />
            <rect
              x={(xO1 + xS1) / 2 - 24}
              y={(yOrig + yShift) / 2 - 8}
              width={48}
              height={20}
              rx="10"
              fill={COLORS.bgSurface}
              stroke={COLORS.amber}
              strokeWidth="1.2"
            />
            <text
              x={(xO1 + xS1) / 2}
              y={(yOrig + yShift) / 2 + 6}
              textAnchor="middle"
              fill={COLORS.amber}
              fontSize="11"
              fontWeight="700"
              className="font-mono-num"
            >
              {formatSigned(shift)}
            </text>
          </g>

          {/* Eje desplazado */}
          <g style={{ opacity: showShift ? 1 : 0.28, transition: 'opacity 360ms ease' }}>
            <text x={padX} y={yShift - 34} fill={COLORS.emerald} fontSize="11" fontWeight="600">
              RESTA EQUIVALENTE AMIGABLE
            </text>
            <line x1={padX} y1={yShift} x2={W - padX} y2={yShift} stroke={COLORS.borderStrong} strokeWidth="2" />
            <line x1={xS1} y1={yShift - 14} x2={xS2} y2={yShift - 14} stroke={COLORS.emerald} strokeWidth="4.5" strokeLinecap="round" />
            <rect
              x={(xS1 + xS2) / 2 - 48}
              y={yShift - 40}
              width={96}
              height={24}
              rx="12"
              fill={COLORS.emeraldSoft}
              stroke={COLORS.emerald}
              strokeWidth="1.6"
            />
            <text
              x={(xS1 + xS2) / 2}
              y={yShift - 24}
              textAnchor="middle"
              fill={COLORS.emerald}
              fontSize="12"
              fontWeight="700"
              className="font-mono-num"
            >
              d = {formatNum(data.result)}
            </text>
            <circle cx={xS1} cy={yShift} r="7" fill={COLORS.violet} stroke={COLORS.bgSurface} strokeWidth="2" />
            <circle cx={xS2} cy={yShift} r="7" fill={COLORS.emerald} stroke={COLORS.bgSurface} strokeWidth="2" />
            <text x={xS1} y={yShift + 22} textAnchor="middle" fill={COLORS.textPrimary} fontSize="13" fontWeight="700" className="font-mono-num">
              {formatNum(sSub)}
            </text>
            <text x={xS2} y={yShift + 22} textAnchor="middle" fill={COLORS.textPrimary} fontSize="13" fontWeight="700" className="font-mono-num">
              {formatNum(sMin)}
            </text>
          </g>

          {/* Resumen inferior */}
          <rect x={padX} y={244} width={W - padX * 2} height={34} rx="10" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />
          <text x={W / 2} y={266} textAnchor="middle" fill={COLORS.textPrimary} fontSize="13" fontWeight="700" className="font-mono-num">
            {formatNum(data.originalMinuend)} − {formatNum(data.originalSubtrahend)}  =  {formatNum(sMin)} − {formatNum(sSub)}  =  {formatNum(data.result)}
          </text>
        </svg>

        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-violet)]" />
            Sustraendo
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-cyan)]" />
            Minuendo original
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[var(--accent-emerald)]" />
            Misma distancia tras desplazar
          </span>
        </div>
      </div>
    );
  }

  // Variante 'shopkeeper' (recta con arcos espaciados hacia hitos redondos, sin solapamiento de etiquetas)
  const jumps = data.jumps;
  const uniqueNodes = Array.from(new Set([data.originalSubtrahend, ...jumps.map((j) => j.to)])).sort((a, b) => a - b);
  const axisY = 200;

  // Escala híbrida no lineal (raíz 0.42 + piso mínimo) para que saltos pequeños como +3/+30 sean igual de legibles que +600
  const nodePositions = new Map<number, number>();
  if (uniqueNodes.length <= 1) {
    uniqueNodes.forEach((v) => nodePositions.set(v, W / 2));
  } else {
    const weights: number[] = [];
    for (let i = 1; i < uniqueNodes.length; i++) {
      const diff = Math.abs(uniqueNodes[i] - uniqueNodes[i - 1]);
      weights.push(Math.max(1, Math.pow(diff, 0.35)));
    }
    const totalW = weights.reduce((acc, w) => acc + w, 0);
    let cursor = padX;
    nodePositions.set(uniqueNodes[0], cursor);
    for (let i = 0; i < weights.length; i++) {
      cursor += (weights[i] / totalW) * lineW;
      nodePositions.set(uniqueNodes[i + 1], cursor);
    }
  }
  const toX = (v: number) => nodePositions.get(v) ?? padX;

  const shownSum = jumps.reduce((acc, j, idx) => (idx <= activeStep || activeStep >= totalSteps - 1 ? acc + j.delta : acc), 0);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Recta del tendero para ${problemText ?? `${data.originalMinuend} − ${data.originalSubtrahend}`}, saltos acumulan ${formatNum(data.result)}`}
      >
        <defs>
          {jumps.map((_, i) => {
            const acc = getStepAccent(i);
            return (
              <marker key={i} id={`hop-${uid}-${i}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill={acc.solid} />
              </marker>
            );
          })}
        </defs>

        <text x={padX} y={30} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Método del tendero: suma saltos hacia delante
        </text>
        <text x={W - padX} y={30} textAnchor="end" fill={COLORS.emerald} fontSize="12" fontWeight="700" className="font-mono-num">
          Distancia: {formatNum(shownSum)} / {formatNum(data.result)}
        </text>

        {/* Eje principal */}
        <line x1={padX - 18} y1={axisY} x2={W - padX + 18} y2={axisY} stroke={COLORS.borderStrong} strokeWidth="2.2" strokeLinecap="round" />

        {/* Arcos de saltos con altura escalonada y etiqueta compacta */}
        {jumps.map((jump, idx) => {
          const state = getStepState(idx, activeStep, Math.max(totalSteps, jumps.length));
          const opacity = getStateOpacity(state, 0.22);
          const accent = getStepAccent(idx);
          const x1 = toX(jump.from);
          const x2 = toX(jump.to);
          const midX = (x1 + x2) / 2;
          const dist = Math.abs(x2 - x1);
          // Escalonado suave para separar visualmente arcos consecutivos
          const archH = Math.max(76, Math.min(138, dist * 0.62 + (idx % 2 === 1 ? 26 : 0)));
          const ctrlY = axisY - archH;
          const badgeText = formatSigned(jump.delta);
          const badgeW = Math.max(54, badgeText.length * 8 + 18);
          // Posición exacta en la cúspide de la curva cuadrática de Bézier (t = 0.5 => y = 0.5*(y0+ctrlY))
          const peakY = axisY - archH * 0.52;

          return (
            <g key={`${jump.from}-${jump.to}-${idx}`} style={{ opacity, transition: 'opacity 320ms ease' }}>
              <path
                d={`M ${x1} ${axisY - 5} Q ${midX} ${ctrlY} ${x2 - (x2 > x1 ? 3 : -3)} ${axisY - 7}`}
                fill="none"
                stroke={accent.solid}
                strokeWidth={state === 'active' ? 3.2 : 2.3}
                strokeLinecap="round"
                markerEnd={`url(#hop-${uid}-${idx})`}
                className={state === 'active' ? 'anim-draw' : undefined}
              />
              {/* Badge del salto en la cúspide del arco */}
              <rect
                x={midX - badgeW / 2}
                y={peakY - 14}
                width={badgeW}
                height={24}
                rx="12"
                fill={COLORS.bgSurface}
                stroke={accent.solid}
                strokeWidth={state === 'active' ? 2 : 1.4}
              />
              <text
                x={midX}
                y={peakY + 2.5}
                textAnchor="middle"
                fill={accent.solid}
                fontSize="12"
                fontWeight="700"
                className="font-mono-num"
              >
                {badgeText}
              </text>
            </g>
          );
        })}

        {/* Nodos de la recta */}
        {uniqueNodes.map((val, idx) => {
          const x = toX(val);
          const prevX = idx > 0 ? toX(uniqueNodes[idx - 1]) : -100;
          const stagger = x - prevX < 52 && idx % 2 === 1;
          const isStart = val === data.originalSubtrahend;
          const isEnd = val === data.originalMinuend;
          const nodeColor = isStart ? COLORS.violet : isEnd ? COLORS.emerald : COLORS.cyan;

          return (
            <g key={`${val}-${idx}`}>
              <line x1={x} y1={axisY - 6} x2={x} y2={axisY + (stagger ? 26 : 12)} stroke={COLORS.borderStrong} strokeWidth="1.5" />
              <circle
                cx={x}
                cy={axisY}
                r={isStart || isEnd ? 7.5 : 5.5}
                fill={nodeColor}
                stroke={COLORS.bgSurface}
                strokeWidth="2"
              />
              <text
                x={x}
                y={axisY + (stagger ? 42 : 27)}
                textAnchor="middle"
                fill={isStart || isEnd ? COLORS.textPrimary : COLORS.textSecondary}
                fontSize={isStart || isEnd ? 13 : 11.5}
                fontWeight={isStart || isEnd ? 700 : 600}
                className="font-mono-num"
              >
                {formatNum(val)}
              </text>
            </g>
          );
        })}

        {/* Cinta inferior de suma de saltos */}
        <rect x={padX} y={248} width={W - padX * 2} height={34} rx="10" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />
        <text x={W / 2} y={270} textAnchor="middle" fill={COLORS.textPrimary} fontSize="13" fontWeight="700" className="font-mono-num">
          {jumps.map((j) => formatNum(j.delta)).join(' + ')} = {formatNum(data.result)}
        </text>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-violet)]" />
          Inicio ({formatNum(data.originalSubtrahend)})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-cyan)]" />
          Hitos redondos
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-emerald)]" />
          Meta ({formatNum(data.originalMinuend)})
        </span>
      </div>
    </div>
  );
};
