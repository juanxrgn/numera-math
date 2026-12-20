import React, { useId } from 'react';
import type { MatrixTransformData } from '../types/math';
import {
  COLORS,
  SVG_CLASS_NAME,
  formatNum,
  sanitizeSvgId,
  type VisualizerCommonProps,
} from './vizHelpers';

export const MatrixTransformViz: React.FC<VisualizerCommonProps<MatrixTransformData>> = ({
  data,
  activeStep,
  totalSteps,
  problemText,
}) => {
  const uid = sanitizeSvgId(useId());
  const W = 720;
  const H = 352;

  const showTransformed = activeStep >= 1 || totalSteps <= 1;
  const showDet = activeStep >= 2 || totalSteps <= 2;

  const [ix, iy] = data.iHat;
  const [jx, jy] = data.jHat;

  // Escala automática para que î', ĵ' e î'+ĵ' quepan siempre cómodamente
  const maxExtent = Math.max(
    2.5,
    Math.abs(ix),
    Math.abs(iy),
    Math.abs(jx),
    Math.abs(jy),
    Math.abs(ix + jx),
    Math.abs(iy + jy)
  );
  const pSize = 266;
  const pLeft = 64;
  const pTop = 50;
  const ox = pLeft + pSize / 2;
  const oy = pTop + pSize / 2;
  const unit = (pSize * 0.42) / maxExtent;

  const tx = (x: number, y: number) => ox + (data.a * x + data.b * y) * unit;
  const ty = (x: number, y: number) => oy - (data.c * x + data.d * y) * unit;

  const bx = (x: number) => ox + x * unit;
  const by = (y: number) => oy - y * unit;

  const areaColor = data.isFlipped ? COLORS.rose : COLORS.emerald;
  const areaSoft = data.isFlipped ? COLORS.roseSoft : COLORS.emeraldSoft;

  const gridRange = [-3, -2, -1, 0, 1, 2, 3];

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={SVG_CLASS_NAME}
        role="img"
        aria-label={`Transformación lineal de matriz ${problemText ?? `[[${data.a},${data.b}],[${data.c},${data.d}]]`}: determinante ${formatNum(data.determinant, 2)}${data.isFlipped ? ', orientación invertida' : ''}`}
      >
        <defs>
          <marker id={`mx-arr-i-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.cyan} />
          </marker>
          <marker id={`mx-arr-j-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill={COLORS.amber} />
          </marker>
          <clipPath id={`mx-clip-${uid}`}>
            <rect x={pLeft} y={pTop} width={pSize} height={pSize} rx="14" />
          </clipPath>
        </defs>

        {/* Encabezado */}
        <text x={36} y={28} fill={COLORS.textPrimary} fontSize="14" fontWeight="700" className="font-display">
          Transformación lineal 2D y área del determinante
        </text>
        <text x={W - 36} y={28} textAnchor="end" fill={areaColor} fontSize="13.5" fontWeight="800" className="font-mono-num">
          det = {formatNum(data.determinant, 2)} {data.isFlipped ? '(invertida)' : ''}
        </text>

        {/* Marco del plano */}
        <rect x={pLeft} y={pTop} width={pSize} height={pSize} rx="14" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

        <g clipPath={`url(#mx-clip-${uid})`}>
          {/* Cuadrícula base tenue */}
          {gridRange.map((k) => (
            <g key={`bg-${k}`} opacity="0.34">
              <line x1={bx(k)} y1={pTop} x2={bx(k)} y2={pTop + pSize} stroke={COLORS.borderStrong} strokeWidth={k === 0 ? 1.4 : 0.8} strokeDasharray={k === 0 ? undefined : '2 3'} />
              <line x1={pLeft} y1={by(k)} x2={pLeft + pSize} y2={by(k)} stroke={COLORS.borderStrong} strokeWidth={k === 0 ? 1.4 : 0.8} strokeDasharray={k === 0 ? undefined : '2 3'} />
            </g>
          ))}

          {/* Cuadrícula transformada */}
          {showTransformed &&
            gridRange.map((k) => (
              <g key={`tg-${k}`} opacity="0.52">
                <line
                  x1={tx(k, -4)}
                  y1={ty(k, -4)}
                  x2={tx(k, 4)}
                  y2={ty(k, 4)}
                  stroke={k === 0 ? COLORS.cyan : COLORS.borderStrong}
                  strokeWidth={k === 0 ? 1.2 : 0.9}
                />
                <line
                  x1={tx(-4, k)}
                  y1={ty(-4, k)}
                  x2={tx(4, k)}
                  y2={ty(4, k)}
                  stroke={k === 0 ? COLORS.amber : COLORS.borderStrong}
                  strokeWidth={k === 0 ? 1.2 : 0.9}
                />
              </g>
            ))}

          {/* Cuadrado unitario original como referencia punteada */}
          <polygon
            points={`${bx(0)},${by(0)} ${bx(1)},${by(0)} ${bx(1)},${by(1)} ${bx(0)},${by(1)}`}
            fill="none"
            stroke={COLORS.textMuted}
            strokeWidth="1.2"
            strokeDasharray="3 3"
            opacity="0.65"
          />

          {/* Paralelogramo sombreado de área |det| */}
          {showDet && (
            <polygon
              points={`${tx(0, 0)},${ty(0, 0)} ${tx(1, 0)},${ty(1, 0)} ${tx(1, 1)},${ty(1, 1)} ${tx(0, 1)},${ty(0, 1)}`}
              fill={areaSoft}
              stroke={areaColor}
              strokeWidth="2"
              opacity="0.88"
            />
          )}

          {/* Vector base î' */}
          <line
            x1={ox}
            y1={oy}
            x2={showTransformed ? bx(ix) : bx(1)}
            y2={showTransformed ? by(iy) : by(0)}
            stroke={COLORS.cyan}
            strokeWidth="3.2"
            strokeLinecap="round"
            markerEnd={`url(#mx-arr-i-${uid})`}
          />

          {/* Vector base ĵ' */}
          <line
            x1={ox}
            y1={oy}
            x2={showTransformed ? bx(jx) : bx(0)}
            y2={showTransformed ? by(jy) : by(1)}
            stroke={COLORS.amber}
            strokeWidth="3.2"
            strokeLinecap="round"
            markerEnd={`url(#mx-arr-j-${uid})`}
          />

          <circle cx={ox} cy={oy} r="4.5" fill={COLORS.bgSurfaceStrong} stroke={COLORS.textPrimary} strokeWidth="2" />
        </g>

        {/* Etiquetas î' y ĵ' */}
        <text
          x={(showTransformed ? bx(ix) : bx(1)) + (ix >= 0 ? 10 : -10)}
          y={(showTransformed ? by(iy) : by(0)) + (iy >= 0 ? -8 : 14)}
          textAnchor={ix >= 0 ? 'start' : 'end'}
          fill={COLORS.cyan}
          fontSize="12.5"
          fontWeight="800"
        >
          î′
        </text>
        <text
          x={(showTransformed ? bx(jx) : bx(0)) + (jx >= 0 ? 10 : -10)}
          y={(showTransformed ? by(jy) : by(1)) + (jy >= 0 ? -8 : 14)}
          textAnchor={jx >= 0 ? 'start' : 'end'}
          fill={COLORS.amber}
          fontSize="12.5"
          fontWeight="800"
        >
          ĵ′
        </text>

        {/* Panel derecho con la matriz y el determinante */}
        <g transform="translate(362, 50)">
          <rect width={322} height={266} rx="18" fill={COLORS.bgElevated} stroke={COLORS.borderSubtle} />

          <text x={20} y={26} fill={COLORS.textMuted} fontSize="10" fontWeight="700">
            MATRIZ 2×2 Y COLUMNAS BASE
          </text>

          {/* Corchetes de la matriz */}
          <g transform="translate(32, 46)">
            <path d="M 14 0 H 0 V 86 H 14" fill="none" stroke={COLORS.textPrimary} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M 116 0 H 130 V 86 H 116" fill="none" stroke={COLORS.textPrimary} strokeWidth="2.4" strokeLinecap="round" />
            {/* Columna î' */}
            <rect x={16} y={8} width={44} height={70} rx="8" fill={COLORS.cyanSoft} />
            <text x={38} y={32} textAnchor="middle" fill={COLORS.cyan} fontSize="20" fontWeight="800" className="font-mono-num">
              {formatNum(data.a, 2)}
            </text>
            <text x={38} y={66} textAnchor="middle" fill={COLORS.cyan} fontSize="20" fontWeight="800" className="font-mono-num">
              {formatNum(data.c, 2)}
            </text>
            {/* Columna ĵ' */}
            <rect x={70} y={8} width={44} height={70} rx="8" fill={COLORS.amberSoft} />
            <text x={92} y={32} textAnchor="middle" fill={COLORS.amber} fontSize="20" fontWeight="800" className="font-mono-num">
              {formatNum(data.b, 2)}
            </text>
            <text x={92} y={66} textAnchor="middle" fill={COLORS.amber} fontSize="20" fontWeight="800" className="font-mono-num">
              {formatNum(data.d, 2)}
            </text>
          </g>

          {/* Lectura de columnas */}
          <text x={182} y={66} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
            DESTINO DE LA BASE
          </text>
          <text x={182} y={89} fill={COLORS.cyan} fontSize="13" fontWeight="800" className="font-mono-num">
            î′ = ({formatNum(ix, 2)}, {formatNum(iy, 2)})
          </text>
          <text x={182} y={114} fill={COLORS.amber} fontSize="13" fontWeight="800" className="font-mono-num">
            ĵ′ = ({formatNum(jx, 2)}, {formatNum(jy, 2)})
          </text>

          {/* Tarjeta determinante */}
          <g style={{ opacity: showDet ? 1 : 0.35, transition: 'opacity 320ms ease' }}>
            <rect x={18} y={152} width={286} height={96} rx="14" fill={areaSoft} stroke={areaColor} strokeWidth="1.8" />
            <text x={32} y={175} fill={COLORS.textMuted} fontSize="9.5" fontWeight="700">
              DETERMINANTE (FACTOR DE ÁREA)
            </text>
            <text x={32} y={205} fill={areaColor} fontSize="24" fontWeight="800" className="font-mono-num">
              det = {formatNum(data.determinant, 2)}
            </text>
            <text x={32} y={229} fill={COLORS.textSecondary} fontSize="10.5" fontWeight="600" className="font-mono-num">
              ad − bc = ({formatNum(data.a, 1)})({formatNum(data.d, 1)}) − ({formatNum(data.b, 1)})({formatNum(data.c, 1)})
            </text>
            <text x={290} y={203} textAnchor="end" fill={areaColor} fontSize="10.5" fontWeight="800">
              {Math.abs(data.determinant) < 1e-6
                ? 'Colapsa a línea'
                : data.isFlipped
                  ? 'Reflejo / invierte'
                  : 'Conserva giro'}
            </text>
          </g>
        </g>
      </svg>

      {/* Leyenda compacta */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-cyan)]" />
          Base transformada î′
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-amber)]" />
          Base transformada ĵ′
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm border"
            style={{ borderColor: areaColor, backgroundColor: areaSoft }}
          />
          Área |det| = {formatNum(Math.abs(data.determinant), 2)} {data.isFlipped ? '(orientación invertida)' : '(orientación positiva)'}
        </span>
      </div>
    </div>
  );
};
