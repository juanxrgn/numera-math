import React, { useMemo } from 'react';
import type { JapaneseLinesData, JapaneseZone } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  getStateOpacity,
  getStepAccent,
  getStepState,
  placeShortEs,
  type VisualizerCommonProps,
} from './vizHelpers';

interface ComputedLine {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isZero: boolean;
  groupIdx: number;
  digit: number;
}

interface ComputedDot {
  key: string;
  x: number;
  y: number;
  zonePos: number; // 0 = izquierda (mayor orden), m+n-2 = derecha (unidades)
  stepIndex: number;
}

export const JapaneseLinesViz: React.FC<VisualizerCommonProps<JapaneseLinesData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const W = 740;
  const H = 370;
  const padX = 48;
  const plotTop = 58;
  const plotBottom = 258;
  const plotW = W - padX * 2;
  const plotH = plotBottom - plotTop;

  const geometry = useMemo(() => {
    const m = Math.max(data.digitsA.length, 1);
    const n = Math.max(data.digitsB.length, 1);
    const numZones = m + n - 1;

    const maxDigit = Math.max(
      1,
      ...data.digitsA.map((g) => g.digit),
      ...data.digitsB.map((g) => g.digit)
    );

    // Espacio interno para las líneas paralelas dentro de un mismo dígito
    const groupSpread = maxDigit === 1 ? 0 : Math.min(0.62, 0.36 + maxDigit * 0.028);
    const subGap = (d: number) => (d <= 1 ? 0 : groupSpread / (d - 1));

    // Extensión de la celosía en coordenadas (u, v)
    const uMin = -0.58;
    const uMax = m - 1 + 0.58;
    const vMin = -0.58;
    const vMax = n - 1 + 0.58;

    // En proyección romboidal:
    // rawX(u, v) = u + v  => constante por zona diagonal (i + j = constante!)
    // rawY(u, v) = v - u  => perpendicular, separa los cruces dentro de cada columna
    const cornersRaw = [
      { x: uMin + vMin, y: vMin - uMin },
      { x: uMax + vMin, y: vMin - uMax },
      { x: uMin + vMax, y: vMax - uMin },
      { x: uMax + vMax, y: vMax - uMax },
    ];
    const minRawX = Math.min(...cornersRaw.map((c) => c.x));
    const maxRawX = Math.max(...cornersRaw.map((c) => c.x));
    const minRawY = Math.min(...cornersRaw.map((c) => c.y));
    const maxRawY = Math.max(...cornersRaw.map((c) => c.y));

    const spanRawX = Math.max(maxRawX - minRawX, 1);
    const spanRawY = Math.max(maxRawY - minRawY, 1);

    // Mantenemos una escala geométrica cercana a 45° dentro de los límites del lienzo
    const scaleX = (plotW - 44) / spanRawX;
    const scaleY = (plotH - 40) / spanRawY;
    const unifiedScale = Math.min(scaleX, scaleY);
    const sx = unifiedScale * (numZones >= 5 ? 1.18 : 1.04);
    const sy = unifiedScale * 0.94;

    // Verificar que no desborde
    const finalSx = sx * spanRawX > plotW - 36 ? (plotW - 36) / spanRawX : sx;
    const finalSy = sy * spanRawY > plotH - 36 ? (plotH - 36) / spanRawY : sy;

    const midRawX = (minRawX + maxRawX) / 2;
    const midRawY = (minRawY + maxRawY) / 2;
    const cx = W / 2;
    const cy = (plotTop + plotBottom) / 2;

    const project = (u: number, v: number) => ({
      x: cx + (u + v - midRawX) * finalSx,
      y: cy + (v - u - midRawY) * finalSy,
    });

    // Mapear zonas del payload por posición de izquierda a derecha (0 .. numZones-1)
    const zoneByPos = new Map<number, JapaneseZone>();
    let extraLeadingZone: JapaneseZone | null = null;

    data.zones.forEach((z) => {
      const powerExp = z.placePower > 0 ? Math.round(Math.log10(z.placePower)) : 0;
      const posFromLeft = numZones - 1 - powerExp;
      if (posFromLeft >= 0 && posFromLeft < numZones) {
        zoneByPos.set(posFromLeft, z);
      } else if (posFromLeft < 0) {
        extraLeadingZone = z;
      }
    });

    // Líneas de A (u = constante, van en diagonal descendente hacia la derecha ↘)
    const linesA: ComputedLine[] = [];
    data.digitsA.forEach((grp, i) => {
      if (grp.digit <= 0) {
        const p1 = project(i, vMin);
        const p2 = project(i, vMax);
        linesA.push({
          key: `a-${i}-zero`,
          x1: p1.x,
          y1: p1.y,
          x2: p2.x,
          y2: p2.y,
          isZero: true,
          groupIdx: i,
          digit: 0,
        });
      } else {
        const step = subGap(grp.digit);
        for (let k = 0; k < grp.digit; k++) {
          const du = grp.digit === 1 ? 0 : -groupSpread / 2 + k * step;
          const p1 = project(i + du, vMin);
          const p2 = project(i + du, vMax);
          linesA.push({
            key: `a-${i}-${k}`,
            x1: p1.x,
            y1: p1.y,
            x2: p2.x,
            y2: p2.y,
            isZero: false,
            groupIdx: i,
            digit: grp.digit,
          });
        }
      }
    });

    // Líneas de B (v = constante, van en diagonal ascendente hacia la derecha ↗)
    const linesB: ComputedLine[] = [];
    data.digitsB.forEach((grp, j) => {
      if (grp.digit <= 0) {
        const p1 = project(uMin, j);
        const p2 = project(uMax, j);
        linesB.push({
          key: `b-${j}-zero`,
          x1: p1.x,
          y1: p1.y,
          x2: p2.x,
          y2: p2.y,
          isZero: true,
          groupIdx: j,
          digit: 0,
        });
      } else {
        const step = subGap(grp.digit);
        for (let l = 0; l < grp.digit; l++) {
          const dv = grp.digit === 1 ? 0 : -groupSpread / 2 + l * step;
          const p1 = project(uMin, j + dv);
          const p2 = project(uMax, j + dv);
          linesB.push({
            key: `b-${j}-${l}`,
            x1: p1.x,
            y1: p1.y,
            x2: p2.x,
            y2: p2.y,
            isZero: false,
            groupIdx: j,
            digit: grp.digit,
          });
        }
      }
    });

    // Intersecciones reales calculadas analíticamente en (i + du, j + dv)
    const dots: ComputedDot[] = [];
    data.digitsA.forEach((gA, i) => {
      if (gA.digit <= 0) return;
      const stepA = subGap(gA.digit);
      data.digitsB.forEach((gB, j) => {
        if (gB.digit <= 0) return;
        const stepB = subGap(gB.digit);
        const zonePos = i + j;
        const matchedZone = zoneByPos.get(zonePos);
        const zStep = matchedZone?.stepIndex ?? numZones - 1 - zonePos;

        for (let k = 0; k < gA.digit; k++) {
          const du = gA.digit === 1 ? 0 : -groupSpread / 2 + k * stepA;
          for (let l = 0; l < gB.digit; l++) {
            const dv = gB.digit === 1 ? 0 : -groupSpread / 2 + l * stepB;
            const p = project(i + du, j + dv);
            dots.push({
              key: `dot-${i}-${k}-${j}-${l}`,
              x: p.x,
              y: p.y,
              zonePos,
              stepIndex: zStep,
            });
          }
        }
      });
    });

    // Centros y anchos de zona vertical
    const zoneColW = finalSx;
    const zoneBands = Array.from({ length: numZones }, (_, zPos) => {
      const centerX = cx + (zPos - midRawX) * finalSx;
      const zone = zoneByPos.get(zPos) ?? data.zones[zPos] ?? {
        zoneIndex: zPos,
        placePower: Math.pow(10, numZones - 1 - zPos),
        count: 0,
        carryIn: 0,
        subtotal: 0,
        digitOut: 0,
        carryOut: 0,
        stepIndex: numZones - 1 - zPos,
      };
      return {
        zPos,
        centerX,
        bandW: Math.max(46, zoneColW * 0.88),
        zone,
      };
    });

    // Etiquetas pequeñas en los extremos para identificar dígitos A y B
    const labelsA = data.digitsA.map((g, i) => {
      const p = project(i, vMin - 0.14);
      return { key: `la-${i}`, x: p.x, y: p.y, digit: g.digit };
    });
    const labelsB = data.digitsB.map((g, j) => {
      const p = project(uMin - 0.14, j);
      return { key: `lb-${j}`, x: p.x, y: p.y, digit: g.digit };
    });

    const dotRadius =
      maxDigit >= 8 || numZones >= 5 ? 2.1 : maxDigit >= 6 ? 2.7 : maxDigit >= 4 ? 3.4 : 4.2;
    const lineStroke = maxDigit >= 7 ? 1.5 : maxDigit >= 5 ? 2.0 : 2.5;

    return {
      linesA,
      linesB,
      dots,
      zoneBands,
      extraLeadingZone: extraLeadingZone as JapaneseZone | null,
      labelsA,
      labelsB,
      dotRadius,
      lineStroke,
      numZones,
    };
  }, [data, plotH, plotW]);

  const effTotal = Math.max(totalSteps, data.zones.length, geometry.numZones);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Multiplicación japonesa con líneas para ${problemText ?? `${data.a} × ${data.b}`}, total ${formatNum(data.total)}`}
      >
        {/* Encabezado */}
        <text x={32} y={26} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Multiplicación japonesa: cruces por zonas
        </text>
        <text x={W - 32} y={26} textAnchor="end" fill={COLORS.emerald} fontSize="13" fontWeight="700" className="font-mono-num">
          {formatNum(data.a)} × {formatNum(data.b)} = {formatNum(data.total)}
        </text>

        {/* Halos verticales por zona (se iluminan según el paso activo) */}
        {geometry.zoneBands.map(({ zPos, centerX, bandW, zone }) => {
          const state = getStepState(zone.stepIndex, activeStep, effTotal);
          const accent = getStepAccent(zone.stepIndex);
          const isActive = state === 'active';
          return (
            <g key={`halo-${zPos}`}>
              <rect
                x={centerX - bandW / 2}
                y={plotTop - 10}
                width={bandW}
                height={plotBottom - plotTop + 18}
                rx="18"
                fill={isActive ? accent.soft : state === 'done' ? COLORS.bgElevated : 'transparent'}
                fillOpacity={isActive ? 0.9 : state === 'done' ? 0.35 : 0}
                stroke={isActive ? accent.solid : COLORS.borderSubtle}
                strokeWidth={isActive ? 1.8 : 1}
                strokeDasharray={isActive ? undefined : '4 5'}
                style={{ transition: 'all 280ms ease' }}
              />
            </g>
          );
        })}

        {/* Líneas diagonales de A (cyan, ↘) */}
        <g>
          {geometry.linesA.map((ln) => (
            <line
              key={ln.key}
              x1={ln.x1}
              y1={ln.y1}
              x2={ln.x2}
              y2={ln.y2}
              stroke={COLORS.cyan}
              strokeWidth={ln.isZero ? 1.5 : geometry.lineStroke}
              strokeOpacity={ln.isZero ? 0.45 : 0.78}
              strokeDasharray={ln.isZero ? '5 5' : undefined}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Líneas diagonales de B (amber, ↗) */}
        <g>
          {geometry.linesB.map((ln) => (
            <line
              key={ln.key}
              x1={ln.x1}
              y1={ln.y1}
              x2={ln.x2}
              y2={ln.y2}
              stroke={COLORS.amber}
              strokeWidth={ln.isZero ? 1.5 : geometry.lineStroke}
              strokeOpacity={ln.isZero ? 0.45 : 0.78}
              strokeDasharray={ln.isZero ? '5 5' : undefined}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* Etiquetas discretas de los dígitos en los extremos */}
        {geometry.labelsA.map((lb) => (
          <g key={lb.key}>
            <circle
              cx={lb.x}
              cy={lb.y}
              r="10"
              fill={COLORS.bgSurface}
              stroke={COLORS.cyan}
              strokeWidth="1.3"
            />
            <text
              x={lb.x}
              y={lb.y + 4}
              textAnchor="middle"
              fill={COLORS.cyan}
              fontSize="10.5"
              fontWeight="800"
              className="font-mono-num"
            >
              {lb.digit}
            </text>
          </g>
        ))}
        {geometry.labelsB.map((lb) => (
          <g key={lb.key}>
            <circle
              cx={lb.x}
              cy={lb.y}
              r="10"
              fill={COLORS.bgSurface}
              stroke={COLORS.amber}
              strokeWidth="1.3"
            />
            <text
              x={lb.x}
              y={lb.y + 4}
              textAnchor="middle"
              fill={COLORS.amber}
              fontSize="10.5"
              fontWeight="800"
              className="font-mono-num"
            >
              {lb.digit}
            </text>
          </g>
        ))}

        {/* Puntos reales de intersección */}
        <g>
          {geometry.dots.map((dot) => {
            const state = getStepState(dot.stepIndex, activeStep, effTotal);
            const accent = getStepAccent(dot.stepIndex);
            const isActive = state === 'active';
            const fillColor = isActive ? accent.solid : state === 'done' ? COLORS.emerald : COLORS.textMuted;
            return (
              <circle
                key={dot.key}
                cx={dot.x}
                cy={dot.y}
                r={isActive ? geometry.dotRadius * 1.25 : geometry.dotRadius}
                fill={fillColor}
                stroke={COLORS.bgSurface}
                strokeWidth={geometry.dotRadius > 2.5 ? 1.2 : 0.6}
                opacity={getStateOpacity(state, 0.35)}
                style={{ transition: 'r 240ms ease, opacity 240ms ease' }}
              />
            );
          })}
        </g>

        {/* Tarjetas de conteo, llevada y dígito final por zona (espaciadas uniformemente para evitar solapamientos) */}
        <g>
          {(() => {
            const totalCards = geometry.zoneBands.length;
            const hasExtra = Boolean(geometry.extraLeadingZone);
            const leftMargin = hasExtra ? 74 : 28;
            const rightMargin = 28;
            const availW = W - leftMargin - rightMargin;
            const slotW = totalCards > 0 ? availW / totalCards : availW;
            const cardGap = 10;
            const cardW = Math.min(Math.max(slotW - cardGap, 66), 148);
            const cardY = 278;

            return geometry.zoneBands.map(({ zPos, centerX, zone }, idx) => {
              const state = getStepState(zone.stepIndex, activeStep, effTotal);
              const accent = getStepAccent(zone.stepIndex);
              const isActive = state === 'active';
              const cardCenterX = leftMargin + slotW * idx + slotW / 2;
              const cardX = cardCenterX - cardW / 2;
              const summaryText =
                zone.carryIn > 0
                  ? `${zone.count}+${zone.carryIn}=${zone.subtotal}`
                  : `${zone.count} ${zone.count === 1 ? 'cruce' : 'cruces'}`;

              return (
                <g
                  key={`card-${zPos}`}
                  style={{ opacity: getStateOpacity(state, 0.36), transition: 'opacity 280ms ease' }}
                  className={isActive ? 'anim-slide' : undefined}
                >
                  {/* Conector suave entre la zona diagonal y su tarjeta inferior */}
                  <path
                    d={`M ${centerX} ${plotBottom + 8} C ${centerX} ${plotBottom + 18}, ${cardCenterX} ${cardY - 12}, ${cardCenterX} ${cardY}`}
                    fill="none"
                    stroke={isActive ? accent.solid : COLORS.borderSubtle}
                    strokeWidth={isActive ? 1.8 : 1.1}
                  />
                  <rect
                    x={cardX}
                    y={cardY}
                    width={cardW}
                    height={76}
                    rx="11"
                    fill={isActive ? accent.soft : COLORS.bgElevated}
                    stroke={isActive ? accent.solid : COLORS.borderStrong}
                    strokeWidth={isActive ? 2 : 1.1}
                  />
                  <text
                    x={cardCenterX}
                    y={cardY + 15}
                    textAnchor="middle"
                    fill={COLORS.textMuted}
                    fontSize="10"
                    fontWeight="700"
                  >
                    {placeShortEs(zone.placePower)}
                  </text>
                  <text
                    x={cardCenterX}
                    y={cardY + 32}
                    textAnchor="middle"
                    fill={COLORS.textSecondary}
                    fontSize={cardW < 82 ? '9.5' : '11'}
                    fontWeight="600"
                    className="font-mono-num"
                  >
                    {summaryText}
                  </text>
                  <text
                    x={cardCenterX}
                    y={cardY + 57}
                    textAnchor="middle"
                    fill={state === 'future' ? COLORS.textMuted : isActive ? accent.solid : COLORS.emerald}
                    fontSize="20"
                    fontWeight="800"
                    className="font-mono-num"
                  >
                    {state === 'future' ? '?' : zone.digitOut}
                  </text>
                  {zone.carryOut > 0 && state !== 'future' && (
                    <text
                      x={cardCenterX}
                      y={cardY + 70}
                      textAnchor="middle"
                      fill={COLORS.amber}
                      fontSize="9"
                      fontWeight="700"
                      className="font-mono-num"
                    >
                      lleva +{zone.carryOut}
                    </text>
                  )}
                </g>
              );
            });
          })()}

          {/* Indicador de llevada extra más a la izquierda si el resultado tiene más dígitos */}
          {geometry.extraLeadingZone && (
            <g className="anim-pop">
              <rect
                x={14}
                y={292}
                width={50}
                height={48}
                rx="10"
                fill={COLORS.emeraldSoft}
                stroke={COLORS.emerald}
                strokeWidth="1.8"
              />
              <text
                x={39}
                y={308}
                textAnchor="middle"
                fill={COLORS.textMuted}
                fontSize="8.5"
                fontWeight="700"
              >
                LLEVA
              </text>
              <text
                x={39}
                y={330}
                textAnchor="middle"
                fill={COLORS.emerald}
                fontSize="18"
                fontWeight="800"
                className="font-mono-num"
              >
                {geometry.extraLeadingZone.digitOut}
              </text>
            </g>
          )}
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-1 w-4 rounded-full bg-[var(--accent-cyan)]" />
          Dígitos de {formatNum(data.a)} (↘)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-1 w-4 rounded-full bg-[var(--accent-amber)]" />
          Dígitos de {formatNum(data.b)} (↗)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-emerald)]" />
          Intersecciones = conteo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 border-t border-dashed border-[var(--text-muted)]" />
          Línea guía = dígito 0
        </span>
      </div>
    </div>
  );
};
