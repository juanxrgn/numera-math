import React from 'react';
import type { ChainPairsData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  getStateOpacity,
  getStepAccent,
  getStepState,
  type VisualizerCommonProps,
} from './vizHelpers';

export const ChainPairsViz: React.FC<VisualizerCommonProps<ChainPairsData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 330;
  const padX = 36;
  const values = data.values.length > 0 ? data.values : [];
  const count = Math.max(values.length, 1);

  const gap = count >= 7 ? 8 : count >= 5 ? 12 : 18;
  const maxCardW = 92;
  const cardW = Math.min(maxCardW, (W - padX * 2 - gap * (count - 1)) / count);
  const totalStripW = cardW * count + gap * (count - 1);
  const startX = (W - totalStripW) / 2;
  const cardY = 60;
  const cardH = 52;

  const getCardCenter = (idx: number) => startX + idx * (cardW + gap) + cardW / 2;

  // Mapear índices a su par para colorear las tarjetas con su paso correspondiente
  const indexToPair = new Map<number, { pairIdx: number; isFriendly: boolean; stepIndex: number; isSolo: boolean }>();
  data.pairs.forEach((p, pairIdx) => {
    const isSolo = p.leftIndex === p.rightIndex;
    indexToPair.set(p.leftIndex, { pairIdx, isFriendly: p.isFriendly, stepIndex: p.stepIndex, isSolo });
    if (!isSolo) {
      indexToPair.set(p.rightIndex, { pairIdx, isFriendly: p.isFriendly, stepIndex: p.stepIndex, isSolo });
    }
  });

  // Ordenar los arcos por distancia entre índices para escalonar alturas sin solapamientos
  const multiPairs = data.pairs
    .map((p, idx) => ({ p, idx, span: Math.abs(p.rightIndex - p.leftIndex) }))
    .filter((item) => item.span > 0);
  const sortedForDepth = [...multiPairs].sort((a, b) => a.span - b.span);
  const depthByPairIdx = new Map<number, number>();
  sortedForDepth.forEach((item, rank) => {
    depthByPairIdx.set(item.idx, rank);
  });

  const maxDepth = Math.max(multiPairs.length - 1, 0);
  const arcBaseY = cardY + cardH;
  const maxArcDrop = 104;

  const effTotal = Math.max(totalSteps, data.pairs.length + 1);
  const showTotal = activeStep >= Math.max(totalSteps - 1, data.pairs.length) || totalSteps <= 1;

  // Suma parcial acumulada de pares completados/activos
  const runningSum = showTotal
    ? data.total
    : data.pairs.reduce(
        (acc, p) => (p.stepIndex <= activeStep ? acc + p.pairSum : acc),
        0
      );

  const fontSizeCard = cardW < 62 ? 14 : cardW < 76 ? 16 : 18;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Emparejamiento inteligente para ${problemText ?? values.map((v) => formatNum(v)).join(' + ')}, total ${formatNum(data.total)}`}
      >
        {/* Encabezado */}
        <text x={padX} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Emparejamiento de sumas en cadena
        </text>
        <text x={W - padX} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13" fontWeight="700" className="font-mono-num">
          {values.length} términos · Total = {formatNum(data.total)}
        </text>

        {/* Arcos conectando cada par */}
        {data.pairs.map((p, pairIdx) => {
          if (p.leftIndex === p.rightIndex) {
            // Valor solitario: pequeño conector vertical hacia su insignia
            const cx = getCardCenter(p.leftIndex);
            const state = getStepState(p.stepIndex, activeStep, effTotal);
            const opacity = getStateOpacity(state, 0.25);
            const color = p.isFriendly ? COLORS.emerald : COLORS.violet;
            const yEnd = arcBaseY + 46;
            return (
              <g key={`solo-${pairIdx}`} style={{ opacity, transition: 'opacity 300ms ease' }}>
                <line
                  x1={cx}
                  y1={arcBaseY + 2}
                  x2={cx}
                  y2={yEnd}
                  stroke={color}
                  strokeWidth={state === 'active' ? 2.4 : 1.7}
                  strokeDasharray="4 3"
                />
                <rect
                  x={cx - 32}
                  y={yEnd}
                  width={64}
                  height={24}
                  rx="12"
                  fill={COLORS.bgSurfaceStrong}
                  stroke={color}
                  strokeWidth={state === 'active' ? 2 : 1.4}
                />
                <text x={cx} y={yEnd + 16} textAnchor="middle" fill={color} fontSize="11.5" fontWeight="800" className="font-mono-num">
                  +{formatNum(p.pairSum)}
                </text>
              </g>
            );
          }

          const x1 = getCardCenter(p.leftIndex);
          const x2 = getCardCenter(p.rightIndex);
          const midX = (x1 + x2) / 2;
          const depth = depthByPairIdx.get(pairIdx) ?? 0;
          const drop = maxDepth === 0 ? 74 : 44 + (depth / maxDepth) * (maxArcDrop - 44);
          const ctrlY = arcBaseY + drop * 1.38;
          const labelY = arcBaseY + drop * 0.72 + 12;

          const state = getStepState(p.stepIndex, activeStep, effTotal);
          const opacity = getStateOpacity(state, 0.22);
          const accent = p.isFriendly
            ? { solid: COLORS.emerald, soft: COLORS.emeraldSoft }
            : getStepAccent(pairIdx);
          const isCurrent = state === 'active';

          const sumText = formatNum(p.pairSum);
          const pillW = Math.max(54, sumText.length * 8.5 + 24);

          return (
            <g
              key={`arc-${pairIdx}`}
              style={{ opacity, transition: 'opacity 320ms ease' }}
            >
              {/* Halo óptico sutil para par amigable activo */}
              {isCurrent && p.isFriendly && (
                <path
                  d={`M ${x1} ${arcBaseY + 2} Q ${midX} ${ctrlY} ${x2} ${arcBaseY + 2}`}
                  fill="none"
                  stroke={COLORS.emerald}
                  strokeWidth="7"
                  strokeOpacity="0.16"
                  strokeLinecap="round"
                />
              )}
              <path
                d={`M ${x1} ${arcBaseY + 2} Q ${midX} ${ctrlY} ${x2} ${arcBaseY + 2}`}
                fill="none"
                stroke={accent.solid}
                strokeWidth={isCurrent ? 2.8 : 2}
                strokeLinecap="round"
                className={isCurrent ? 'anim-draw' : undefined}
              />
              {/* Puntos ancla */}
              <circle cx={x1} cy={arcBaseY + 2} r={isCurrent ? 4.5 : 3.5} fill={accent.solid} />
              <circle cx={x2} cy={arcBaseY + 2} r={isCurrent ? 4.5 : 3.5} fill={accent.solid} />

              {/* Píldora con la suma del par */}
              <g className={isCurrent ? 'anim-pop' : undefined}>
                <rect
                  x={midX - pillW / 2}
                  y={labelY - 12}
                  width={pillW}
                  height={24}
                  rx="12"
                  fill={COLORS.bgSurfaceStrong}
                  stroke={accent.solid}
                  strokeWidth={isCurrent ? 2.1 : 1.4}
                />
                <text
                  x={midX}
                  y={labelY + 4}
                  textAnchor="middle"
                  fill={accent.solid}
                  fontSize="12"
                  fontWeight="800"
                  className="font-mono-num"
                >
                  {sumText}
                  {p.isFriendly ? ' ★' : ''}
                </text>
              </g>
            </g>
          );
        })}

        {/* Tarjetas numéricas superiores */}
        {values.map((val, idx) => {
          const x = startX + idx * (cardW + gap);
          const meta = indexToPair.get(idx);
          const state = meta ? getStepState(meta.stepIndex, activeStep, effTotal) : 'done';
          const opacity = getStateOpacity(state, 0.45);
          const accent = meta
            ? meta.isFriendly
              ? { solid: COLORS.emerald, soft: COLORS.emeraldSoft }
              : getStepAccent(meta.pairIdx)
            : { solid: COLORS.borderStrong, soft: COLORS.bgElevated };
          const isCurrent = state === 'active';

          return (
            <g key={`card-${idx}`} style={{ opacity, transition: 'opacity 300ms ease' }}>
              <rect
                x={x}
                y={cardY}
                width={cardW}
                height={cardH}
                rx="13"
                fill={isCurrent ? accent.soft : COLORS.bgSurfaceStrong}
                stroke={isCurrent ? accent.solid : meta ? accent.solid : COLORS.borderStrong}
                strokeWidth={isCurrent ? 2.3 : 1.3}
              />
              {/* Brillo especular superior sutil */}
              <line
                x1={x + 12}
                y1={cardY + 1.5}
                x2={x + cardW - 12}
                y2={cardY + 1.5}
                stroke={COLORS.glassSpecular}
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.7"
              />
              <text
                x={x + cardW / 2}
                y={cardY + cardH / 2 + 6}
                textAnchor="middle"
                fill={COLORS.textPrimary}
                fontSize={fontSizeCard}
                fontWeight="800"
                className="font-mono-num"
              >
                {formatNum(val)}
              </text>

              {/* Signo + entre tarjetas */}
              {idx < values.length - 1 && (
                <text
                  x={x + cardW + gap / 2}
                  y={cardY + cardH / 2 + 5}
                  textAnchor="middle"
                  fill={COLORS.textMuted}
                  fontSize="13"
                  fontWeight="700"
                >
                  +
                </text>
              )}
            </g>
          );
        })}

        {/* Resumen inferior de sumas parciales + total */}
        <g transform={`translate(${padX}, 238)`}>
          <rect
            width={W - padX * 2}
            height={72}
            rx="16"
            fill={COLORS.bgElevated}
            stroke={COLORS.borderSubtle}
            strokeWidth="1.2"
          />

          {/* Fichas de cada par sumado */}
          <text x={18} y={24} fill={COLORS.textMuted} fontSize="10.5" fontWeight="700">
            SUMAS DE PARES
          </text>

          {(() => {
            const visiblePairs = data.pairs.slice(0, 5);
            const chipAreaW = W - padX * 2 - 210;
            const chipGap = 8;
            const chipW = Math.min(100, (chipAreaW - chipGap * Math.max(visiblePairs.length - 1, 0)) / Math.max(visiblePairs.length, 1));
            return visiblePairs.map((p, idx) => {
              const state = getStepState(p.stepIndex, activeStep, effTotal);
              const color = p.isFriendly ? COLORS.emerald : getStepAccent(idx).solid;
              const soft = p.isFriendly ? COLORS.emeraldSoft : getStepAccent(idx).soft;
              const cx = 18 + idx * (chipW + chipGap);
              return (
                <g key={`chip-${idx}`} style={{ opacity: getStateOpacity(state, 0.25), transition: 'opacity 260ms ease' }}>
                  <rect
                    x={cx}
                    y={32}
                    width={chipW}
                    height={28}
                    rx="8"
                    fill={state === 'active' ? soft : COLORS.bgSurfaceStrong}
                    stroke={color}
                    strokeWidth={state === 'active' ? 1.8 : 1.1}
                  />
                  <text
                    x={cx + chipW / 2}
                    y={50}
                    textAnchor="middle"
                    fill={COLORS.textPrimary}
                    fontSize={chipW < 68 ? 10.5 : 12}
                    fontWeight="800"
                    className="font-mono-num"
                  >
                    {formatNum(p.pairSum)}
                  </text>
                </g>
              );
            });
          })()}

          {/* Total final destacado a la derecha */}
          <g transform={`translate(${W - padX * 2 - 180}, 14)`}>
            <rect
              width={162}
              height={46}
              rx="12"
              fill={showTotal ? COLORS.emeraldSoft : COLORS.cyanSoft}
              stroke={showTotal ? COLORS.emerald : COLORS.cyan}
              strokeWidth="1.8"
            />
            <text x={14} y={18} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              {showTotal ? 'TOTAL FINAL' : 'ACUMULADO'}
            </text>
            <text
              x={148}
              y={35}
              textAnchor="end"
              fill={showTotal ? COLORS.emerald : COLORS.cyan}
              fontSize="19"
              fontWeight="800"
              className="font-mono-num"
            >
              {formatNum(runningSum)}
            </text>
          </g>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-emerald)]" />
          Par amigable ★ (múltiplo redondo)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-cyan)]" />
          Par agrupado
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Total ({formatNum(data.total)})
        </span>
      </div>
    </div>
  );
};
