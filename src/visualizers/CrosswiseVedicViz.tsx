import React from 'react';
import type { CrosswiseVedicData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  getStepAccent,
  type VisualizerCommonProps,
} from './vizHelpers';

export const CrosswiseVedicViz: React.FC<VisualizerCommonProps<CrosswiseVedicData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const numDigits = Math.max(data.digitsA.length, data.digitsB.length, 1);
  const W = 720;
  const H = 330;

  // Panel izquierdo: matriz de dígitos + líneas cruzadas
  const matrixCenterX = 220;
  const colGap = numDigits >= 4 ? 64 : 84;
  const startX = matrixCenterX - ((numDigits - 1) * colGap) / 2;
  const yRowA = 90;
  const yRowB = 186;
  const yRes = 256;

  // Índice activo seguro
  const safeStageIdx = Math.min(Math.max(activeStep, 0), Math.max(data.stages.length - 1, 0));
  const activeStage = data.stages[safeStageIdx];
  const activeAccent = getStepAccent(safeStageIdx);

  // Construir los dígitos del resultado visibles de derecha a izquierda
  const totalDigitsStr = String(Math.abs(Math.round(data.total)));
  const totalSlots = Math.max(totalDigitsStr.length, data.stages.length);
  const resultDigits = Array.from({ length: totalSlots }, (_, rightIdx) => {
    const stageMatch = data.stages[rightIdx];
    const fallbackDigit =
      rightIdx < totalDigitsStr.length
        ? Number(totalDigitsStr[totalDigitsStr.length - 1 - rightIdx])
        : null;
    const revealed = rightIdx <= activeStep || activeStep >= totalSteps - 1;
    return {
      rightIdx,
      digit: stageMatch ? stageMatch.digitOut : fallbackDigit,
      revealed,
      isActive: rightIdx === safeStageIdx,
    };
  });

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Multiplicación védica vertical y en cruz para ${problemText ?? `${data.a} × ${data.b}`}, resultado ${formatNum(data.total)}`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Védico: vertical y en cruz (Urdhva-Tiryagbhyam)
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.textMuted} fontSize="12" className="font-mono-num">
          {formatNum(data.a)} × {formatNum(data.b)} = {formatNum(data.total)}
        </text>

        {/* Marco del diagrama cruzado */}
        <rect
          x={36}
          y={48}
          width={368}
          height={254}
          rx="16"
          fill={COLORS.bgElevated}
          stroke={COLORS.borderSubtle}
        />

        {/* Líneas de conexión de la etapa activa (índice 0 = unidades a la derecha) */}
        {activeStage &&
          activeStage.links.map(([idxAFromRight, idxBFromRight], lIdx) => {
            const arrIdxA = numDigits - 1 - idxAFromRight;
            const arrIdxB = numDigits - 1 - idxBFromRight;
            if (arrIdxA < 0 || arrIdxA >= numDigits || arrIdxB < 0 || arrIdxB >= numDigits) {
              return null;
            }
            const x1 = startX + arrIdxA * colGap;
            const x2 = startX + arrIdxB * colGap;
            const lineColor = getStepAccent(lIdx).solid;
            return (
              <line
                key={`link-${safeStageIdx}-${lIdx}`}
                x1={x1}
                y1={yRowA + 22}
                x2={x2}
                y2={yRowB - 22}
                stroke={lineColor}
                strokeWidth="3.2"
                strokeLinecap="round"
                className="anim-draw"
              />
            );
          })}

        {/* Dígitos de A (arriba) */}
        {data.digitsA.map((d, i) => {
          const x = startX + i * colGap;
          const rightIdx = numDigits - 1 - i;
          const isLinked = activeStage?.links.some(([aR]) => aR === rightIdx) ?? false;
          return (
            <g key={`da-${i}`}>
              <rect
                x={x - 24}
                y={yRowA - 22}
                width={48}
                height={44}
                rx="11"
                fill={isLinked ? COLORS.cyanSoft : COLORS.bgSurface}
                stroke={isLinked ? COLORS.cyan : COLORS.borderStrong}
                strokeWidth={isLinked ? 2.2 : 1.2}
              />
              <text
                x={x}
                y={yRowA + 8}
                textAnchor="middle"
                fill={COLORS.textPrimary}
                fontSize="22"
                fontWeight="800"
                className="font-mono-num"
              >
                {d}
              </text>
            </g>
          );
        })}

        {/* Signo × */}
        <text x={startX - 42} y={(yRowA + yRowB) / 2 + 6} textAnchor="middle" fill={COLORS.textMuted} fontSize="18" fontWeight="700">
          ×
        </text>

        {/* Dígitos de B (abajo) */}
        {data.digitsB.map((d, i) => {
          const x = startX + i * colGap;
          const rightIdx = numDigits - 1 - i;
          const isLinked = activeStage?.links.some(([, bR]) => bR === rightIdx) ?? false;
          return (
            <g key={`db-${i}`}>
              <rect
                x={x - 24}
                y={yRowB - 22}
                width={48}
                height={44}
                rx="11"
                fill={isLinked ? COLORS.amberSoft : COLORS.bgSurface}
                stroke={isLinked ? COLORS.amber : COLORS.borderStrong}
                strokeWidth={isLinked ? 2.2 : 1.2}
              />
              <text
                x={x}
                y={yRowB + 8}
                textAnchor="middle"
                fill={COLORS.textPrimary}
                fontSize="22"
                fontWeight="800"
                className="font-mono-num"
              >
                {d}
              </text>
            </g>
          );
        })}

        {/* Línea divisoria del resultado */}
        <line x1={62} y1={222} x2={378} y2={222} stroke={COLORS.borderStrong} strokeWidth="2" />

        {/* Resultado construido de derecha a izquierda */}
        {(() => {
          const rCount = resultDigits.length;
          const rGap = rCount >= 6 ? 40 : rCount >= 5 ? 48 : 56;
          const rRightX = matrixCenterX + ((rCount - 1) * rGap) / 2;
          return resultDigits.map((slot) => {
            const x = rRightX - slot.rightIdx * rGap;
            return (
              <g key={`res-${slot.rightIdx}`}>
                <rect
                  x={x - 19}
                  y={yRes - 18}
                  width={38}
                  height={38}
                  rx="9"
                  fill={slot.isActive ? COLORS.emeraldSoft : slot.revealed ? COLORS.bgSurface : 'transparent'}
                  stroke={slot.isActive ? COLORS.emerald : slot.revealed ? COLORS.borderStrong : COLORS.borderSubtle}
                  strokeWidth={slot.isActive ? 2.2 : 1.2}
                  strokeDasharray={slot.revealed ? undefined : '3 3'}
                />
                <text
                  x={x}
                  y={yRes + 7}
                  textAnchor="middle"
                  fill={slot.isActive ? COLORS.emerald : slot.revealed ? COLORS.textPrimary : COLORS.textMuted}
                  fontSize="19"
                  fontWeight="800"
                  className="font-mono-num"
                >
                  {slot.revealed && slot.digit !== null ? slot.digit : '?'}
                </text>
              </g>
            );
          });
        })()}

        {/* Panel derecho: desglose de la etapa activa */}
        {activeStage && (
          <g transform="translate(424, 48)" key={`panel-${safeStageIdx}`}>
            <rect
              x={0}
              y={0}
              width={260}
              height={254}
              rx="16"
              fill={COLORS.bgElevated}
              stroke={activeAccent.solid}
              strokeWidth="1.6"
            />
            <rect
              x={16}
              y={16}
              width={228}
              height={28}
              rx="8"
              fill={activeAccent.soft}
            />
            <text x={130} y={35} textAnchor="middle" fill={activeAccent.solid} fontSize="11.5" fontWeight="700">
              Paso {safeStageIdx + 1}: {activeStage.label}
            </text>

            <text x={16} y={70} fill={COLORS.textMuted} fontSize="10.5" fontWeight="600">
              OPERACIÓN
            </text>
            <text x={16} y={92} fill={COLORS.textPrimary} fontSize="14.5" fontWeight="700" className="font-mono-num">
              {activeStage.formula} = {activeStage.rawValue}
            </text>

            <line x1={16} y1={110} x2={244} y2={110} stroke={COLORS.borderSubtle} />

            <text x={16} y={134} fill={COLORS.textMuted} fontSize="10.5" fontWeight="600">
              CON ACARREO
            </text>
            <text x={16} y={156} fill={COLORS.textPrimary} fontSize="14.5" fontWeight="700" className="font-mono-num">
              {activeStage.carryIn > 0
                ? `${activeStage.rawValue} + ${activeStage.carryIn} (llevada) = ${activeStage.combined}`
                : `${activeStage.rawValue} (sin llevada)`}
            </text>

            {/* Cajas de salida: dígito y llevada */}
            <rect x={16} y={180} width={108} height={56} rx="11" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.5" />
            <text x={70} y={199} textAnchor="middle" fill={COLORS.emerald} fontSize="10" fontWeight="700">
              ESCRIBO
            </text>
            <text x={70} y={225} textAnchor="middle" fill={COLORS.emerald} fontSize="22" fontWeight="800" className="font-mono-num">
              {activeStage.digitOut}
            </text>

            <rect x={136} y={180} width={108} height={56} rx="11" fill={COLORS.amberSoft} stroke={COLORS.amber} strokeWidth="1.5" />
            <text x={190} y={199} textAnchor="middle" fill={COLORS.amber} fontSize="10" fontWeight="700">
              LLEVO
            </text>
            <text x={190} y={225} textAnchor="middle" fill={COLORS.amber} fontSize="22" fontWeight="800" className="font-mono-num">
              {activeStage.carryOut}
            </text>
          </g>
        )}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-cyan)] bg-[var(--accent-cyan-soft)]" />
          Dígito de {formatNum(data.a)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)]" />
          Dígito de {formatNum(data.b)} / llevada
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          Dígito escrito (derecha → izquierda)
        </span>
      </div>
    </div>
  );
};
