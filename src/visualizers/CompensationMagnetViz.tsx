import React, { useId } from 'react';
import type { CompensationMagnetData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  sanitizeSvgId,
  type VisualizerCommonProps,
} from './vizHelpers';

export const CompensationMagnetViz: React.FC<VisualizerCommonProps<CompensationMagnetData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const rawId = useId();
  const uid = sanitizeSvgId(rawId);

  const W = 720;
  const H = 300;
  const padX = 42;
  const barAreaX = 112;
  const barAreaMaxW = W - barAreaX - 58;
  const barH = 44;

  const isTransfer = data.mode === 'transfer';
  const isRoundedA = data.roundedSide === 'a';

  const maxVal = Math.max(
    data.originalA,
    data.originalB,
    data.targetA,
    data.targetB,
    Math.max(data.originalA, data.originalB) + data.delta,
    1
  );
  const scale = (v: number) => Math.max(18, (Math.max(v, 0) / maxVal) * barAreaMaxW);

  const stepShowMagnet = activeStep >= 1 || totalSteps <= 1;
  const stepShowResult = activeStep >= Math.max(totalSteps - 1, 2) || totalSteps <= 2;

  const yA = 92;
  const yB = 178;

  const wOrigA = scale(data.originalA);
  const wOrigB = scale(data.originalB);
  const wDelta = Math.max(24, (data.delta / maxVal) * barAreaMaxW);

  // Anchos efectivos después del imán
  const wShowA = isTransfer && stepShowMagnet ? (isRoundedA ? wOrigA + wDelta : Math.max(18, wOrigA - wDelta)) : wOrigA;
  const wShowB = isTransfer && stepShowMagnet ? (!isRoundedA ? wOrigB + wDelta : Math.max(18, wOrigB - wDelta)) : wOrigB;

  const sourceY = isRoundedA ? yB : yA;
  const targetY = isRoundedA ? yA : yB;
  const sourceEndX = barAreaX + (isRoundedA ? wOrigB : wOrigA);
  const targetEndX = barAreaX + (isRoundedA ? wOrigA : wOrigB);

  const arrowStartY = sourceY < targetY ? sourceY + barH : sourceY;
  const arrowEndY = sourceY < targetY ? targetY : targetY + barH;
  const arrowCtrlX = Math.max(sourceEndX, targetEndX) + 52;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Compensación magnética para ${problemText ?? `${data.originalA} + ${data.originalB}`}: ${data.milestoneLabel}, total ${formatNum(data.total)}`}
      >
        <defs>
          <marker
            id={`arrow-${uid}`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.amber} />
          </marker>
          <pattern
            id={`hatch-${uid}`}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="8" stroke={COLORS.amber} strokeWidth="2.4" strokeOpacity="0.55" />
          </pattern>
        </defs>

        {/* Encabezado */}
        <text x={padX} y={30} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          {isTransfer ? 'Transferencia magnética al número redondo' : 'Exceso redondo y compensación'}
        </text>
        <text
          x={W - padX}
          y={30}
          textAnchor="end"
          fill={COLORS.amber}
          fontSize="12"
          fontWeight="600"
          className="font-mono-num"
        >
          {data.milestoneLabel}
        </text>

        {/* Barra A */}
        <g>
          <text
            x={barAreaX - 14}
            y={yA + barH / 2 + 5}
            textAnchor="end"
            fill={COLORS.textSecondary}
            fontSize="12.5"
            fontWeight="600"
          >
            {isRoundedA ? 'Imán (A)' : 'Donante (A)'}
          </text>
          <rect
            x={barAreaX}
            y={yA}
            width={isTransfer ? wShowA : wOrigA}
            height={barH}
            rx="10"
            fill={COLORS.cyanSoft}
            stroke={COLORS.cyan}
            strokeWidth={isRoundedA ? 2.2 : 1.5}
            style={{ transition: 'width 450ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
          <text
            x={barAreaX + 14}
            y={yA + barH / 2 + 5}
            fill={COLORS.textPrimary}
            fontSize="15"
            fontWeight="700"
            className="font-mono-num"
          >
            {formatNum(isTransfer && stepShowMagnet ? data.targetA : data.originalA)}
          </text>

          {/* Pieza magnetizada extra para modo overshoot en A */}
          {!isTransfer && isRoundedA && stepShowMagnet && (
            <g className="anim-pop">
              <rect
                x={barAreaX + wOrigA + 3}
                y={yA}
                width={wDelta}
                height={barH}
                rx="8"
                fill={`url(#hatch-${uid})`}
                stroke={COLORS.amber}
                strokeWidth="2"
                strokeDasharray="5 3"
              />
              <text
                x={barAreaX + wOrigA + 3 + wDelta / 2}
                y={yA - 10}
                textAnchor="middle"
                fill={COLORS.amber}
                fontSize="12"
                fontWeight="700"
                className="font-mono-num"
              >
                +{formatNum(data.delta)}
              </text>
            </g>
          )}

          {/* Indicador de porción añadida/quitada en transfer */}
          {isTransfer && stepShowMagnet && (
            <text
              x={barAreaX + wShowA + 10}
              y={yA + barH / 2 + 4}
              fill={isRoundedA ? COLORS.amber : COLORS.rose}
              fontSize="12"
              fontWeight="700"
              className="font-mono-num"
            >
              {isRoundedA ? `+${formatNum(data.delta)}` : `−${formatNum(data.delta)}`}
            </text>
          )}
        </g>

        {/* Barra B */}
        <g>
          <text
            x={barAreaX - 14}
            y={yB + barH / 2 + 5}
            textAnchor="end"
            fill={COLORS.textSecondary}
            fontSize="12.5"
            fontWeight="600"
          >
            {!isRoundedA ? 'Imán (B)' : 'Donante (B)'}
          </text>
          <rect
            x={barAreaX}
            y={yB}
            width={isTransfer ? wShowB : wOrigB}
            height={barH}
            rx="10"
            fill={COLORS.violetSoft}
            stroke={COLORS.violet}
            strokeWidth={!isRoundedA ? 2.2 : 1.5}
            style={{ transition: 'width 450ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
          <text
            x={barAreaX + 14}
            y={yB + barH / 2 + 5}
            fill={COLORS.textPrimary}
            fontSize="15"
            fontWeight="700"
            className="font-mono-num"
          >
            {formatNum(isTransfer && stepShowMagnet ? data.targetB : data.originalB)}
          </text>

          {/* Pieza magnetizada extra para modo overshoot en B */}
          {!isTransfer && !isRoundedA && stepShowMagnet && (
            <g className="anim-pop">
              <rect
                x={barAreaX + wOrigB + 3}
                y={yB}
                width={wDelta}
                height={barH}
                rx="8"
                fill={`url(#hatch-${uid})`}
                stroke={COLORS.amber}
                strokeWidth="2"
                strokeDasharray="5 3"
              />
              <text
                x={barAreaX + wOrigB + 3 + wDelta / 2}
                y={yB - 10}
                textAnchor="middle"
                fill={COLORS.amber}
                fontSize="12"
                fontWeight="700"
                className="font-mono-num"
              >
                +{formatNum(data.delta)}
              </text>
            </g>
          )}

          {isTransfer && stepShowMagnet && (
            <text
              x={barAreaX + wShowB + 10}
              y={yB + barH / 2 + 4}
              fill={!isRoundedA ? COLORS.amber : COLORS.rose}
              fontSize="12"
              fontWeight="700"
              className="font-mono-num"
            >
              {!isRoundedA ? `+${formatNum(data.delta)}` : `−${formatNum(data.delta)}`}
            </text>
          )}
        </g>

        {/* Flecha curva de transferencia */}
        {isTransfer && stepShowMagnet && (
          <g className="anim-draw">
            <path
              d={`M ${Math.min(sourceEndX - 10, barAreaX + barAreaMaxW - 10)} ${arrowStartY} C ${Math.min(arrowCtrlX, W - 26)} ${arrowStartY}, ${Math.min(arrowCtrlX, W - 26)} ${arrowEndY}, ${Math.min(targetEndX + 8, barAreaX + barAreaMaxW - 6)} ${arrowEndY}`}
              fill="none"
              stroke={COLORS.amber}
              strokeWidth="2.5"
              strokeLinecap="round"
              markerEnd={`url(#arrow-${uid})`}
            />
            <rect
              x={Math.min(arrowCtrlX - 38, W - 82)}
              y={(yA + yB + barH) / 2 - 13}
              width={56}
              height={26}
              rx="13"
              fill={COLORS.bgSurface}
              stroke={COLORS.amber}
              strokeWidth="1.6"
            />
            <text
              x={Math.min(arrowCtrlX - 10, W - 54)}
              y={(yA + yB + barH) / 2 + 5}
              textAnchor="middle"
              fill={COLORS.amber}
              fontSize="12"
              fontWeight="700"
              className="font-mono-num"
            >
              → {formatNum(data.delta)}
            </text>
          </g>
        )}

        {/* Etiqueta de resta posterior para overshoot */}
        {!isTransfer && stepShowResult && (
          <g className="anim-slide">
            <rect
              x={padX}
              y={50}
              width={W - padX * 2}
              height={26}
              rx="8"
              fill={COLORS.roseSoft}
              stroke={COLORS.rose}
              strokeWidth="1"
            />
            <text
              x={W / 2}
              y={67}
              textAnchor="middle"
              fill={COLORS.textPrimary}
              fontSize="11.5"
              fontWeight="600"
              className="font-mono-num"
            >
              Sumamos +{formatNum(data.delta)} para redondear y al final devolvemos −{formatNum(data.delta)}
            </text>
          </g>
        )}

        {/* Cinta inferior de ecuación equivalente */}
        <g transform={`translate(${padX}, 244)`} style={{ opacity: stepShowResult ? 1 : 0.4, transition: 'opacity 300ms ease' }}>
          <rect
            x={0}
            y={0}
            width={W - padX * 2}
            height={40}
            rx="12"
            fill={COLORS.emeraldSoft}
            stroke={COLORS.emerald}
            strokeWidth="1.4"
          />
          <text
            x={(W - padX * 2) / 2}
            y={25}
            textAnchor="middle"
            fill={COLORS.textPrimary}
            fontSize="13.5"
            fontWeight="700"
            className="font-mono-num"
          >
            {isTransfer
              ? `${formatNum(data.originalA)} + ${formatNum(data.originalB)}  =  ${formatNum(data.targetA)} + ${formatNum(data.targetB)}  =  ${formatNum(data.total)}`
              : `${formatNum(data.targetA)} ${data.originalB >= 0 ? '+' : '−'} ${formatNum(Math.abs(data.targetB))} − ${formatNum(data.delta)}  =  ${formatNum(data.total)}`}
          </text>
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Operando A
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-violet)] bg-[var(--accent-violet-soft)]" />
          Operando B
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Porción magnética ({formatNum(data.delta)})
        </span>
      </div>
    </div>
  );
};
