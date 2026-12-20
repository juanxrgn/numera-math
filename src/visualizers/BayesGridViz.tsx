import React from 'react';
import type { BayesGridData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  clamp,
  formatNum,
  type VisualizerCommonProps,
} from './vizHelpers';

export const BayesGridViz: React.FC<VisualizerCommonProps<BayesGridData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 720;
  const H = 350;

  const pop = Math.max(1, data.population || 1000);
  const vp = Math.max(0, data.truePositives);
  const fn = Math.max(0, data.falseNegatives);
  const fp = Math.max(0, data.falsePositives);
  const vn = Math.max(0, data.trueNegatives);

  const sick = vp + fn;
  const healthy = fp + vn;
  const totalPos = vp + fp;

  const showSplit = activeStep >= 1 || totalSteps <= 1;
  const showPosterior = activeStep >= 2 || totalSteps <= 2;

  // Área principal del rectángulo de población (1000 personas)
  const boxX = 36;
  const boxY = 74;
  const boxW = 648;
  const boxH = 148;

  // Ancho mínimo visual para que la columna minoritaria siempre sea legible
  const rawSickRatio = sick / pop;
  const sickW = sick === 0 ? 0 : healthy === 0 ? boxW : clamp(rawSickRatio * boxW, 92, boxW - 92);
  const healthyW = boxW - sickW;

  // Alturas internas con mínimo legible cuando el valor > 0
  const vpRatio = sick > 0 ? vp / sick : 0;
  const vpH = vp === 0 ? 0 : fn === 0 ? boxH : clamp(vpRatio * boxH, 34, boxH - 34);
  const fnH = boxH - vpH;

  const fpRatio = healthy > 0 ? fp / healthy : 0;
  const fpH = fp === 0 ? 0 : vn === 0 ? boxH : clamp(fpRatio * boxH, 34, boxH - 34);
  const vnH = boxH - fpH;

  const gap = sick > 0 && healthy > 0 ? 6 : 0;
  const leftW = Math.max(0, sickW - gap / 2);
  const rightX = boxX + sickW + gap / 2;
  const rightW = Math.max(0, healthyW - gap / 2);

  // Barra proporcional inferior de positivos: VP / (VP + FP)
  const barX = 36;
  const barY = 264;
  const barW = 420;
  const barH = 30;
  const vpBarW =
    totalPos > 0
      ? vp === 0
        ? 0
        : fp === 0
          ? barW
          : clamp((vp / totalPos) * barW, 18, barW - 18)
      : 0;
  const fpBarW = totalPos > 0 ? barW - vpBarW : 0;

  const vpSmall = leftW < 120 || vpH < 46;
  const fpSmall = rightW < 120 || fpH < 46;
  const fnSmall = leftW < 120 || fnH < 46;
  const vnSmall = rightW < 120 || vnH < 46;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Frecuencias naturales de Bayes para ${problemText ?? `población ${pop}`}: probabilidad posterior ${formatNum(data.posteriorPct, 1)}% (${formatNum(vp)} verdaderos positivos de ${formatNum(totalPos)} positivos totales)`}
      >
        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Teorema de Bayes en frecuencias naturales ({formatNum(pop)} personas)
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={COLORS.emerald} fontSize="13.5" fontWeight="800" className="font-mono-num">
          {showPosterior ? `P(E|+) = ${formatNum(data.posteriorPct, 1)}%` : `Prevalencia ${formatNum(data.prevalencePct, 1)}%`}
        </text>

        {/* Etiquetas superiores de las dos columnas */}
        {sick > 0 && (
          <text
            x={boxX + leftW / 2}
            y={56}
            textAnchor="middle"
            fill={COLORS.emerald}
            fontSize="11.5"
            fontWeight="700"
          >
            {leftW >= 145
              ? `Con condición: ${formatNum(sick)} (${formatNum(data.prevalencePct, 1)}%)`
              : `Condición: ${formatNum(sick)}`}
          </text>
        )}
        {healthy > 0 && (
          <text
            x={rightX + rightW / 2}
            y={56}
            textAnchor="middle"
            fill={COLORS.textSecondary}
            fontSize="11.5"
            fontWeight="700"
          >
            Sin condición: {formatNum(healthy)} ({formatNum(100 - data.prevalencePct, 1)}%)
          </text>
        )}

        {/* Líneas guía discretas bajo etiquetas */}
        {sick > 0 && (
          <line x1={boxX + 4} y1={64} x2={boxX + leftW - 4} y2={64} stroke={COLORS.emerald} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        )}
        {healthy > 0 && (
          <line x1={rightX + 4} y1={64} x2={rightX + rightW - 4} y2={64} stroke={COLORS.borderStrong} strokeWidth="2" strokeLinecap="round" />
        )}

        {/* Marco sutil de fondo */}
        <rect x={boxX - 2} y={boxY - 2} width={boxW + 4} height={boxH + 4} rx="14" fill="none" stroke={COLORS.borderSubtle} strokeWidth="1" />

        {/* Columna izquierda: Con condición (VP arriba, FN abajo) */}
        {sick > 0 && !showSplit && (
          <g style={{ transition: 'opacity 300ms ease' }}>
            <rect x={boxX} y={boxY} width={leftW} height={boxH} rx="10" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.8" />
            <text x={boxX + leftW / 2} y={boxY + boxH / 2 - 4} textAnchor="middle" fill={COLORS.emerald} fontSize="15" fontWeight="800" className="font-mono-num">
              {formatNum(sick)}
            </text>
            <text x={boxX + leftW / 2} y={boxY + boxH / 2 + 14} textAnchor="middle" fill={COLORS.textSecondary} fontSize="10.5" fontWeight="600">
              casos reales
            </text>
          </g>
        )}

        {sick > 0 && showSplit && (
          <g style={{ transition: 'opacity 320ms ease' }}>
            {/* VP */}
            {vp > 0 && (
              <g>
                <rect
                  x={boxX}
                  y={boxY}
                  width={leftW}
                  height={Math.max(2, vpH - (fn > 0 ? 3 : 0))}
                  rx="9"
                  fill={COLORS.emeraldSoft}
                  stroke={COLORS.emerald}
                  strokeWidth={showPosterior ? 2.4 : 1.7}
                />
                {!vpSmall ? (
                  <>
                    <text x={boxX + leftW / 2} y={boxY + vpH / 2 - 5} textAnchor="middle" fill={COLORS.emerald} fontSize="15" fontWeight="800" className="font-mono-num">
                      VP: {formatNum(vp)}
                    </text>
                    <text x={boxX + leftW / 2} y={boxY + vpH / 2 + 12} textAnchor="middle" fill={COLORS.textSecondary} fontSize="10" fontWeight="600">
                      Test + (real)
                    </text>
                  </>
                ) : (
                  <text x={boxX + leftW / 2} y={boxY + vpH / 2 + 4} textAnchor="middle" fill={COLORS.emerald} fontSize="11.5" fontWeight="800" className="font-mono-num">
                    VP {formatNum(vp)}
                  </text>
                )}
              </g>
            )}

            {/* FN */}
            {fn > 0 && (
              <g style={{ opacity: showPosterior ? 0.52 : 0.94, transition: 'opacity 300ms ease' }}>
                <rect
                  x={boxX}
                  y={boxY + vpH + (vp > 0 ? 3 : 0)}
                  width={leftW}
                  height={Math.max(2, fnH - (vp > 0 ? 3 : 0))}
                  rx="9"
                  fill={COLORS.violetSoft}
                  stroke={COLORS.violet}
                  strokeWidth="1.4"
                />
                {!fnSmall ? (
                  <>
                    <text x={boxX + leftW / 2} y={boxY + vpH + fnH / 2 - 2} textAnchor="middle" fill={COLORS.violet} fontSize="13.5" fontWeight="800" className="font-mono-num">
                      FN: {formatNum(fn)}
                    </text>
                    <text x={boxX + leftW / 2} y={boxY + vpH + fnH / 2 + 14} textAnchor="middle" fill={COLORS.textSecondary} fontSize="9.5" fontWeight="600">
                      Test − (omitido)
                    </text>
                  </>
                ) : (
                  <text x={boxX + leftW / 2} y={boxY + vpH + fnH / 2 + 5} textAnchor="middle" fill={COLORS.violet} fontSize="10.5" fontWeight="700" className="font-mono-num">
                    FN {formatNum(fn)}
                  </text>
                )}
              </g>
            )}
          </g>
        )}

        {/* Columna derecha: Sin condición (FP arriba, VN abajo) */}
        {healthy > 0 && !showSplit && (
          <g style={{ transition: 'opacity 300ms ease' }}>
            <rect x={rightX} y={boxY} width={rightW} height={boxH} rx="10" fill={COLORS.bgElevated} stroke={COLORS.borderStrong} strokeWidth="1.5" />
            <text x={rightX + rightW / 2} y={boxY + boxH / 2 - 4} textAnchor="middle" fill={COLORS.textPrimary} fontSize="16" fontWeight="800" className="font-mono-num">
              {formatNum(healthy)}
            </text>
            <text x={rightX + rightW / 2} y={boxY + boxH / 2 + 14} textAnchor="middle" fill={COLORS.textMuted} fontSize="11" fontWeight="600">
              personas sanas
            </text>
          </g>
        )}

        {healthy > 0 && showSplit && (
          <g style={{ transition: 'opacity 320ms ease' }}>
            {/* FP */}
            {fp > 0 && (
              <g>
                <rect
                  x={rightX}
                  y={boxY}
                  width={rightW}
                  height={Math.max(2, fpH - (vn > 0 ? 3 : 0))}
                  rx="9"
                  fill={COLORS.roseSoft}
                  stroke={COLORS.rose}
                  strokeWidth={showPosterior ? 2.4 : 1.7}
                />
                {!fpSmall ? (
                  <>
                    <text x={rightX + rightW / 2} y={boxY + fpH / 2 - 4} textAnchor="middle" fill={COLORS.rose} fontSize="15" fontWeight="800" className="font-mono-num">
                      FP: {formatNum(fp)}
                    </text>
                    <text x={rightX + rightW / 2} y={boxY + fpH / 2 + 13} textAnchor="middle" fill={COLORS.textSecondary} fontSize="10.5" fontWeight="600">
                      Falsa alarma (Test + en sanos)
                    </text>
                  </>
                ) : (
                  <text x={rightX + rightW / 2} y={boxY + fpH / 2 + 4} textAnchor="middle" fill={COLORS.rose} fontSize="12" fontWeight="800" className="font-mono-num">
                    FP: {formatNum(fp)} (falsa alarma)
                  </text>
                )}
              </g>
            )}

            {/* VN */}
            {vn > 0 && (
              <g style={{ opacity: showPosterior ? 0.48 : 0.94, transition: 'opacity 300ms ease' }}>
                <rect
                  x={rightX}
                  y={boxY + fpH + (fp > 0 ? 3 : 0)}
                  width={rightW}
                  height={Math.max(2, vnH - (fp > 0 ? 3 : 0))}
                  rx="9"
                  fill={COLORS.bgElevated}
                  stroke={COLORS.borderStrong}
                  strokeWidth="1.4"
                />
                {!vnSmall ? (
                  <>
                    <text x={rightX + rightW / 2} y={boxY + fpH + vnH / 2 - 3} textAnchor="middle" fill={COLORS.textPrimary} fontSize="15" fontWeight="800" className="font-mono-num">
                      VN: {formatNum(vn)}
                    </text>
                    <text x={rightX + rightW / 2} y={boxY + fpH + vnH / 2 + 14} textAnchor="middle" fill={COLORS.textMuted} fontSize="10.5" fontWeight="600">
                      Test − correcto (descartados)
                    </text>
                  </>
                ) : (
                  <text x={rightX + rightW / 2} y={boxY + fpH + vnH / 2 + 5} textAnchor="middle" fill={COLORS.textPrimary} fontSize="11.5" fontWeight="700" className="font-mono-num">
                    VN: {formatNum(vn)}
                  </text>
                )}
              </g>
            )}
          </g>
        )}

        {/* Nota de escala si se aplicó ancho mínimo */}
        {(sick > 0 && healthy > 0 && rawSickRatio < 0.14) && (
          <text x={boxX} y={boxY + boxH + 17} fill={COLORS.textMuted} fontSize="9.5" fontStyle="italic">
            * Columna izquierda ampliada para lectura visual; los valores y la barra inferior usan las frecuencias exactas.
          </text>
        )}

        {/* Sección inferior: Barra proporcional VP / (VP + FP) */}
        <g style={{ opacity: showPosterior ? 1 : 0.34, transition: 'opacity 320ms ease' }}>
          <rect x={24} y={244} width={672} height={92} rx="16" fill={COLORS.bgElevated} stroke={showPosterior ? COLORS.emerald : COLORS.borderSubtle} strokeWidth={showPosterior ? 1.5 : 1} />

          <text x={barX} y={260 - 2} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            SOLO ENTRE LOS {formatNum(totalPos)} RESULTADOS POSITIVOS (VP + FP)
          </text>

          {/* Barra apilada */}
          <rect x={barX} y={barY + 6} width={barW} height={barH} rx="9" fill={COLORS.bgInset} stroke={COLORS.borderSubtle} />
          {vpBarW > 0 && (
            <rect
              x={barX}
              y={barY + 6}
              width={vpBarW}
              height={barH}
              rx={fpBarW === 0 ? '9' : '6'}
              fill={COLORS.emerald}
              opacity="0.88"
            />
          )}
          {fpBarW > 0 && (
            <rect
              x={barX + vpBarW}
              y={barY + 6}
              width={fpBarW}
              height={barH}
              rx={vpBarW === 0 ? '9' : '6'}
              fill={COLORS.rose}
              opacity="0.72"
            />
          )}

          {/* Texto dentro de la barra si cabe */}
          {vpBarW >= 46 && (
            <text x={barX + vpBarW / 2} y={barY + 25} textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800" className="font-mono-num">
              {formatNum(vp)}
            </text>
          )}
          {fpBarW >= 54 && (
            <text x={barX + vpBarW + fpBarW / 2} y={barY + 25} textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800" className="font-mono-num">
              {formatNum(fp)}
            </text>
          )}

          {/* Fórmula textual limpia */}
          <text x={barX} y={barY + 55} fill={COLORS.textSecondary} fontSize="11.5" fontWeight="600" className="font-mono-num">
            {formatNum(vp)} / ({formatNum(vp)} + {formatNum(fp)}) = {formatNum(vp)} / {formatNum(totalPos)} ={' '}
            <tspan fill={COLORS.emerald} fontWeight="800">
              {formatNum(data.posteriorPct, 1)}%
            </tspan>
          </text>

          {/* Tarjeta derecha de resultado posterior */}
          <rect x={480} y={258} width={200} height={64} rx="12" fill={COLORS.emeraldSoft} stroke={COLORS.emerald} strokeWidth="1.6" />
          <text x={580} y={278} textAnchor="middle" fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            PROBABILIDAD REAL SI DA +
          </text>
          <text x={580} y={306} textAnchor="middle" fill={COLORS.emerald} fontSize="24" fontWeight="800" className="font-mono-num">
            {formatNum(data.posteriorPct, 1)}%
          </text>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-emerald)] bg-[var(--accent-emerald-soft)]" />
          VP ({formatNum(vp)}) Verdadero positivo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-rose)] bg-[var(--accent-rose-soft)]" />
          FP ({formatNum(fp)}) Falso positivo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--accent-violet)] bg-[var(--accent-violet-soft)]" />
          FN ({formatNum(fn)}) Falso negativo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)]" />
          VN ({formatNum(vn)}) Verdadero negativo
        </span>
      </div>
    </div>
  );
};
