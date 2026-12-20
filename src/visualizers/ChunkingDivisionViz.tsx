import React from 'react';
import type { ChunkingDivisionData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  getStateOpacity,
  getStepAccent,
  getStepState,
  type VisualizerCommonProps,
} from './vizHelpers';

export const ChunkingDivisionViz: React.FC<VisualizerCommonProps<ChunkingDivisionData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 340;
  const tankX = 86;
  const tankY = 58;
  const tankW = 240;
  const tankH = 226;

  const chunks = data.chunks;
  const hasRemainder = data.remainder > 0;
  const totalVal = Math.max(data.dividend, 1);

  // Asignar alturas proporcionales garantizando un mínimo legible por bloque
  const rawSegments: Array<{ key: string; value: number; isRem: boolean }> = [
    ...chunks.map((c, i) => ({ key: `c-${i}`, value: Math.max(c.chunkValue, 0), isRem: false })),
    ...(hasRemainder ? [{ key: 'rem', value: Math.max(data.remainder, 0), isRem: true }] : []),
  ];

  const minH = rawSegments.length > 5 ? 24 : 30;
  const rawHeights = rawSegments.map((s) => Math.max(minH, (s.value / totalVal) * tankH));
  const sumRawH = rawHeights.reduce((a, b) => a + b, 0);
  const segHeights =
    sumRawH > 0 ? rawHeights.map((h) => (h / sumRawH) * tankH) : rawHeights.map(() => tankH / Math.max(rawHeights.length, 1));

  let cursorY = tankY;
  const positionedChunks = chunks.map((chunk, idx) => {
    const h = segHeights[idx] ?? 26;
    const y = cursorY;
    cursorY += h;
    return { chunk, idx, y, h };
  });

  const remH = hasRemainder ? (segHeights[chunks.length] ?? 26) : 0;
  const remY = cursorY;

  const effTotal = Math.max(totalSteps, chunks.length);
  const partialQuotient = chunks.reduce(
    (acc, c) => (c.stepIndex <= activeStep || activeStep >= totalSteps - 1 ? acc + c.multiplier : acc),
    0
  );

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`División por bloques para ${problemText ?? `${data.dividend} ÷ ${data.divisor}`}, cociente ${formatNum(data.quotient)}, resto ${formatNum(data.remainder)}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          División por bloques: rebanando el dividendo
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.textMuted} fontSize="12" className="font-mono-num">
          {formatNum(data.dividend)} ÷ {formatNum(data.divisor)}
        </text>

        {/* Etiqueta total lateral */}
        <line x1={62} y1={tankY} x2={62} y2={tankY + tankH} stroke={COLORS.borderStrong} strokeWidth="2" />
        <line x1={56} y1={tankY} x2={68} y2={tankY} stroke={COLORS.borderStrong} strokeWidth="2" />
        <line x1={56} y1={tankY + tankH} x2={68} y2={tankY + tankH} stroke={COLORS.borderStrong} strokeWidth="2" />
        <text
          x={48}
          y={tankY + tankH / 2 + 4}
          textAnchor="end"
          fill={COLORS.textSecondary}
          fontSize="12"
          fontWeight="700"
          className="font-mono-num"
        >
          {formatNum(data.dividend)}
        </text>

        {/* Contenedor del tanque */}
        <rect
          x={tankX - 3}
          y={tankY - 3}
          width={tankW + 6}
          height={tankH + 6}
          rx="14"
          fill={COLORS.bgElevated}
          stroke={COLORS.borderStrong}
          strokeWidth="1.6"
        />

        {/* Bloques rebanados */}
        {positionedChunks.map(({ chunk, idx, y, h }) => {
          const state = getStepState(chunk.stepIndex, activeStep, effTotal);
          const accent = getStepAccent(idx);
          const opacity = getStateOpacity(state, 0.25);
          const isActive = state === 'active';

          return (
            <g
              key={`chunk-${idx}`}
              style={{ opacity, transition: 'opacity 300ms ease' }}
              className={isActive ? 'anim-slide' : undefined}
            >
              <rect
                x={tankX + 2}
                y={y + 1.5}
                width={tankW - 4}
                height={Math.max(12, h - 3)}
                rx="7"
                fill={accent.soft}
                stroke={accent.solid}
                strokeWidth={isActive ? 2.4 : 1.3}
              />
              <text
                x={tankX + 14}
                y={y + h / 2 + 4}
                fill={COLORS.textPrimary}
                fontSize={h < 28 ? 10.5 : 12.5}
                fontWeight="700"
                className="font-mono-num"
              >
                {formatNum(chunk.multiplier)} × {formatNum(data.divisor)}
              </text>
              <text
                x={tankX + tankW - 14}
                y={y + h / 2 + 4}
                textAnchor="end"
                fill={accent.solid}
                fontSize={h < 28 ? 10.5 : 12.5}
                fontWeight="800"
                className="font-mono-num"
              >
                −{formatNum(chunk.chunkValue)}
              </text>
            </g>
          );
        })}

        {/* Bloque de resto */}
        {hasRemainder && (
          <g style={{ opacity: activeStep >= chunks.length - 1 || activeStep >= totalSteps - 1 ? 1 : 0.35, transition: 'opacity 300ms ease' }}>
            <rect
              x={tankX + 2}
              y={remY + 1.5}
              width={tankW - 4}
              height={Math.max(16, remH - 3)}
              rx="7"
              fill={COLORS.roseSoft}
              stroke={COLORS.rose}
              strokeWidth="1.8"
              strokeDasharray="4 3"
            />
            <text
              x={tankX + tankW / 2}
              y={remY + remH / 2 + 4}
              textAnchor="middle"
              fill={COLORS.rose}
              fontSize="12"
              fontWeight="800"
              className="font-mono-num"
            >
              Resto: {formatNum(data.remainder)}
            </text>
          </g>
        )}

        {/* Panel derecho: suma del cociente */}
        <g transform="translate(364, 58)">
          <rect
            x={0}
            y={0}
            width={320}
            height={226}
            rx="16"
            fill={COLORS.bgElevated}
            stroke={COLORS.borderSubtle}
          />
          <text x={20} y={28} fill={COLORS.textMuted} fontSize="11" fontWeight="700">
            REBANADAS ACUMULADAS (COCIENTE)
          </text>

          {/* Lista compacta de hasta 5 multiplicadores (o 4 + resumen si hay más) */}
          {chunks.slice(0, chunks.length > 5 ? 4 : 5).map((chunk, idx) => {
            const state = getStepState(chunk.stepIndex, activeStep, effTotal);
            const accent = getStepAccent(idx);
            const rowY = 48 + idx * 25;
            return (
              <g key={`row-${idx}`} style={{ opacity: getStateOpacity(state, 0.3) }}>
                <circle cx={26} cy={rowY + 8} r="4.5" fill={accent.solid} />
                <text x={38} y={rowY + 12} fill={COLORS.textPrimary} fontSize="12" fontWeight="600" className="font-mono-num">
                  +{formatNum(chunk.multiplier)} grupos ({formatNum(chunk.chunkValue)})
                </text>
                <text x={300} y={rowY + 12} textAnchor="end" fill={COLORS.textMuted} fontSize="11" className="font-mono-num">
                  queda {formatNum(chunk.remainingAfter)}
                </text>
              </g>
            );
          })}
          {chunks.length > 5 && (
            <text x={20} y={163} fill={COLORS.textMuted} fontSize="11">
              …y {chunks.length - 4} bloques adicionales
            </text>
          )}

          {/* Badge cociente final */}
          <rect x={16} y={176} width={288} height={36} rx="10" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.5" />
          <text x={30} y={199} fill={COLORS.textPrimary} fontSize="12.5" fontWeight="700" className="font-mono-num">
            Cociente: {formatNum(partialQuotient)} / {formatNum(data.quotient)}
          </text>
          {!hasRemainder ? (
            <g>
              <rect x={224} y={183} width={70} height={22} rx="11" fill={COLORS.emerald} />
              <text x={259} y={198} textAnchor="middle" fill="#ffffff" fontSize="10.5" fontWeight="800">
                ¡Exacta!
              </text>
            </g>
          ) : (
            <text x={292} y={199} textAnchor="end" fill={COLORS.rose} fontSize="12" fontWeight="700" className="font-mono-num">
              R = {formatNum(data.remainder)}
            </text>
          )}
        </g>

        {/* Ecuación resumen */}
        <rect x={36} y={298} width={W - 72} height={30} rx="9" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />
        <text x={W / 2} y={318} textAnchor="middle" fill={COLORS.textPrimary} fontSize="12.5" fontWeight="700" className="font-mono-num">
          {chunks.map((c) => formatNum(c.multiplier)).join(' + ')} = {formatNum(data.quotient)}
          {hasRemainder ? `  (resto ${formatNum(data.remainder)})` : '  (división exacta)'}
        </text>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Bloque = múltiplo × {formatNum(data.divisor)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Cociente acumulado
        </span>
        {hasRemainder && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-rose)] bg-[var(--accent-rose-soft)]" />
            Resto ({formatNum(data.remainder)})
          </span>
        )}
      </div>
    </div>
  );
};
