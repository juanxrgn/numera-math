import React from 'react';
import type { VedicComplementData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  getStateOpacity,
  getStepState,
  type VisualizerCommonProps,
} from './vizHelpers';

export const VedicComplementViz: React.FC<VisualizerCommonProps<VedicComplementData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const digits = data.digits;
  const hasLeading = data.leadingResultDigit !== undefined && data.leadingResultDigit > 0;
  const totalCols = digits.length + (hasLeading ? 1 : 0);

  const W = 720;
  const H = 315;
  const padX = 48;
  const gap = totalCols >= 5 ? 12 : 18;
  const maxCardW = Math.min(108, (W - padX * 2 - gap * Math.max(totalCols - 1, 0)) / Math.max(totalCols, 1));
  const rowW = totalCols * maxCardW + Math.max(totalCols - 1, 0) * gap;
  const startX = (W - rowW) / 2;

  const yTop = 64;
  const yBridge = 132;
  const yBot = 190;
  const cardH = 54;

  const effTotal = Math.max(totalSteps, digits.length);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Complemento védico todos de 9 y el último de 10 para ${problemText ?? `${data.minuend} − ${data.subtrahend}`}, resultado ${formatNum(data.result)}`}
      >
        {/* Encabezado */}
        <text x={padX} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Regla védica: «Todos de 9 y el último de 10»
        </text>
        <text x={W - padX} y={28} textAnchor="end" fill={COLORS.textMuted} fontSize="12" className="font-mono-num">
          {formatNum(data.minuend)} − {formatNum(data.subtrahend)}
        </text>

        {/* Tarjeta prefijo (si minuend no es potencia exacta de 10) */}
        {hasLeading && (
          <g className="anim-slide">
            <rect
              x={startX}
              y={yTop}
              width={maxCardW}
              height={cardH}
              rx="12"
              fill={COLORS.violetSoft}
              stroke={COLORS.violet}
              strokeWidth="1.6"
            />
            <text
              x={startX + maxCardW / 2}
              y={yTop + 20}
              textAnchor="middle"
              fill={COLORS.violet}
              fontSize="10"
              fontWeight="700"
            >
              PRÉSTAMO
            </text>
            <text
              x={startX + maxCardW / 2}
              y={yTop + 42}
              textAnchor="middle"
              fill={COLORS.textPrimary}
              fontSize="18"
              fontWeight="700"
              className="font-mono-num"
            >
              −1
            </text>

            <line
              x1={startX + maxCardW / 2}
              y1={yTop + cardH + 6}
              x2={startX + maxCardW / 2}
              y2={yBot - 6}
              stroke={COLORS.violet}
              strokeWidth="2"
              strokeDasharray="4 3"
            />

            <rect
              x={startX}
              y={yBot}
              width={maxCardW}
              height={cardH}
              rx="12"
              fill={COLORS.emeraldSoft}
              stroke={COLORS.emerald}
              strokeWidth="2"
            />
            <text
              x={startX + maxCardW / 2}
              y={yBot + 34}
              textAnchor="middle"
              fill={COLORS.emerald}
              fontSize="24"
              fontWeight="800"
              className="font-mono-num"
            >
              {data.leadingResultDigit}
            </text>
          </g>
        )}

        {/* Columnas de dígitos */}
        {digits.map((pair, idx) => {
          const colIdx = idx + (hasLeading ? 1 : 0);
          const x = startX + colIdx * (maxCardW + gap);
          const cx = x + maxCardW / 2;
          const state = getStepState(idx, activeStep, effTotal);
          const opacity = getStateOpacity(state, 0.3);
          const isTen = pair.baseRule === 10;
          const ruleColor = isTen ? COLORS.amber : COLORS.cyan;
          const ruleSoft = isTen ? COLORS.amberSoft : COLORS.cyanSoft;

          return (
            <g key={`${pair.position}-${idx}`} style={{ opacity, transition: 'opacity 320ms ease' }}>
              {/* Tarjeta dígito del sustraendo */}
              <rect
                x={x}
                y={yTop}
                width={maxCardW}
                height={cardH}
                rx="12"
                fill={COLORS.bgElevated}
                stroke={state === 'active' ? ruleColor : COLORS.borderStrong}
                strokeWidth={state === 'active' ? 2.2 : 1.4}
              />
              <text
                x={cx}
                y={yTop + 36}
                textAnchor="middle"
                fill={COLORS.textPrimary}
                fontSize="24"
                fontWeight="700"
                className="font-mono-num"
              >
                {pair.topDigit}
              </text>

              {/* Puente de complemento */}
              <line
                x1={cx}
                y1={yTop + cardH + 2}
                x2={cx}
                y2={yBridge - 2}
                stroke={ruleColor}
                strokeWidth="2"
              />
              <rect
                x={cx - Math.min(34, maxCardW * 0.44)}
                y={yBridge - 2}
                width={Math.min(68, maxCardW * 0.88)}
                height={32}
                rx="16"
                fill={ruleSoft}
                stroke={ruleColor}
                strokeWidth={state === 'active' ? 2 : 1.3}
              />
              <text
                x={cx}
                y={yBridge + 19}
                textAnchor="middle"
                fill={ruleColor}
                fontSize="12.5"
                fontWeight="800"
                className="font-mono-num"
              >
                {pair.baseRule} − {pair.topDigit}
              </text>
              <line
                x1={cx}
                y1={yBridge + 30}
                x2={cx}
                y2={yBot - 2}
                stroke={ruleColor}
                strokeWidth="2"
              />

              {/* Etiqueta "último" */}
              {pair.isFirstNonZeroFromRight && (
                <text
                  x={cx}
                  y={yTop - 8}
                  textAnchor="middle"
                  fill={COLORS.amber}
                  fontSize="10"
                  fontWeight="700"
                >
                  ÚLTIMO ≠ 0
                </text>
              )}

              {/* Tarjeta dígito resultado */}
              <rect
                x={x}
                y={yBot}
                width={maxCardW}
                height={cardH}
                rx="12"
                fill={state === 'future' ? COLORS.bgElevated : COLORS.emeraldSoft}
                stroke={state === 'active' ? COLORS.emerald : state === 'future' ? COLORS.borderSubtle : COLORS.emerald}
                strokeWidth={state === 'active' ? 2.4 : 1.6}
                className={state === 'active' ? 'anim-pop' : undefined}
              />
              <text
                x={cx}
                y={yBot + 35}
                textAnchor="middle"
                fill={state === 'future' ? COLORS.textMuted : COLORS.emerald}
                fontSize="24"
                fontWeight="800"
                className="font-mono-num"
              >
                {state === 'future' ? '?' : pair.complement}
              </text>
            </g>
          );
        })}

        {/* Resultado acoplado abajo */}
        <g transform={`translate(${padX}, 260)`}>
          <rect
            x={0}
            y={0}
            width={W - padX * 2}
            height={38}
            rx="12"
            fill={COLORS.emeraldSoft}
            stroke={COLORS.emerald}
            strokeWidth="1.5"
          />
          <text
            x={(W - padX * 2) / 2}
            y={24}
            textAnchor="middle"
            fill={COLORS.textPrimary}
            fontSize="14"
            fontWeight="700"
            className="font-mono-num"
          >
            {formatNum(data.minuend)} − {formatNum(data.subtrahend)}  =  {formatNum(data.result)}
          </text>
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Complemento a 9
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Último dígito ≠ 0 (a 10)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Dígito del resultado
        </span>
      </div>
    </div>
  );
};
