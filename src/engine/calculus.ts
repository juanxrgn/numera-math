import type {
  DerivativeSlopeData,
  Difficulty,
  IntegralRiemannData,
  MathMethodDefinition,
  MatrixTransformData,
  MethodInputs,
  MethodTrace,
  PythagorasVectorData,
  QuadraticSquareData,
  TraceStep,
  UnitCircleTrigData,
} from '../types/math';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function gcd(x: number, y: number): number {
  let a = Math.abs(Math.round(x));
  let b = Math.abs(Math.round(y));
  while (b !== 0) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

function formatEs(n: number, maxFrac = 2): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: maxFrac }).format(n);
}

/* ============================================================================
 * 1. Derivada Visual — Pendiente Tangente
 * ========================================================================== */
function formatQuadraticFx(a: number, b: number): string {
  const parts: string[] = [];
  if (a !== 0) {
    parts.push(a === 1 ? 'x²' : a === -1 ? '−x²' : `${a}x²`);
  }
  if (b !== 0) {
    if (parts.length === 0) {
      parts.push(b === 1 ? 'x' : b === -1 ? '−x' : `${b}x`);
    } else {
      const absB = Math.abs(b);
      const bText = absB === 1 ? 'x' : `${absB}x`;
      parts.push(b > 0 ? `+ ${bText}` : `− ${bText}`);
    }
  }
  return parts.length > 0 ? `f(x) = ${parts.join(' ')}` : 'f(x) = 0';
}

function formatDerivFx(a: number, b: number): string {
  const twoA = 2 * a;
  const parts: string[] = [];
  if (twoA !== 0) {
    parts.push(twoA === 1 ? 'x' : twoA === -1 ? '−x' : `${twoA}x`);
  }
  if (b !== 0) {
    if (parts.length === 0) {
      parts.push(b < 0 ? `−${Math.abs(b)}` : `${b}`);
    } else {
      parts.push(b > 0 ? `+ ${b}` : `− ${Math.abs(b)}`);
    }
  }
  return parts.length > 0 ? `f'(x) = ${parts.join(' ')}` : "f'(x) = 0";
}

function solveDerivativeSlope(inputs: MethodInputs): MethodTrace {
  const coeffA = clamp(Math.round(inputs.a), -3, 3);
  const coeffB = clamp(Math.round(inputs.b), -6, 6);
  const x0 = clamp(Math.round(inputs.c ?? 2), -4, 4);
  const coeffC = 0;

  const y0 = coeffA * x0 * x0 + coeffB * x0 + coeffC;
  const slope = 2 * coeffA * x0 + coeffB;
  const formulaFx = formatQuadraticFx(coeffA, coeffB);
  const formulaDeriv = formatDerivFx(coeffA, coeffB);

  const samplePoints: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 33; i++) {
    const x = Number((-5 + (i * 10) / 32).toFixed(4));
    const y = Number((coeffA * x * x + coeffB * x + coeffC).toFixed(4));
    samplePoints.push({ x, y });
  }

  const interceptB = y0 - slope * x0;
  const tangentText =
    interceptB === 0
      ? `y = ${slope}x`
      : `y = ${slope}x ${interceptB > 0 ? '+' : '−'} ${Math.abs(interceptB)}`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Evalúa la posición del punto de tangencia',
      narration: `Sustituimos x₀ = ${x0} en ${formulaFx} para conocer la altura exacta sobre la curva.`,
      expression: `f(${x0}) = ${coeffA}·(${x0})² + (${coeffB})·(${x0}) = ${y0}`,
      runningValue: y0,
      highlightKey: 'point',
      visualData: { x0, y0 },
    },
    {
      index: 1,
      title: 'Aplica la regla de la potencia para derivar',
      narration: `El exponente baja a multiplicar y disminuye en 1: la derivada de ax² es 2ax y la de bx es b.`,
      expression: `${formulaFx}  →  ${formulaDeriv}`,
      runningValue: `2·(${coeffA})x + (${coeffB})`,
      highlightKey: 'rule',
      visualData: { coeffA, coeffB, formulaDeriv },
    },
    {
      index: 2,
      title: `Calcula la pendiente instantánea en x₀ = ${x0}`,
      narration: `Evaluamos f'(${x0}) = 2·(${coeffA})·(${x0}) + (${coeffB}) = ${slope}. La curva ${slope > 0 ? 'sube' : slope < 0 ? 'baja' : 'es totalmente horizontal (mínimo/máximo)'} en ese instante.`,
      expression: `f'(${x0}) = ${slope}`,
      runningValue: slope,
      highlightKey: 'slope',
      visualData: { slope },
    },
    {
      index: 3,
      title: 'Recta tangente local',
      narration: `La recta que besa a la curva en (${x0}, ${y0}) con pendiente ${slope} es ${tangentText}.`,
      expression: `Tangente: ${tangentText}`,
      runningValue: slope,
      highlightKey: 'done',
      visualData: { tangentText, interceptB },
    },
  ];

  const visual: DerivativeSlopeData = {
    kind: 'derivative-slope',
    coeffA,
    coeffB,
    coeffC,
    x0,
    y0,
    slope,
    formulaFx,
    formulaDeriv,
    samplePoints,
  };

  return {
    methodId: 'calc-derivative-slope',
    visualizer: 'derivative-slope',
    inputs: { a: coeffA, b: coeffB, c: x0 },
    problemText: `Pendiente de ${formulaFx} en x₀ = ${x0}`,
    answer: slope,
    formattedAnswer: formatEs(slope, 0),
    exactNote: `Punto de tangencia: (${x0}, ${y0}) · ${formulaDeriv} · Tangente: ${tangentText}.`,
    steps,
    visual,
    visualSummary: { y0, slope, formulaFx, formulaDeriv },
  };
}

function generateDerivativeSlope(difficulty: Difficulty) {
  let a = 1;
  let b = 0;
  let x0 = 2;
  if (difficulty === 1) {
    a = 1;
    b = 0;
    x0 = randInt(1, 4);
  } else if (difficulty === 2) {
    a = [1, -1, 2][randInt(0, 2)];
    b = randInt(-2, 2);
    x0 = randInt(-3, 3);
  } else if (difficulty === 3) {
    a = [-2, -1, 1, 2][randInt(0, 3)];
    b = randInt(-4, 4);
    x0 = randInt(-4, 4);
  } else {
    a = [-3, -2, -1, 1, 2, 3][randInt(0, 5)];
    b = randInt(-6, 6);
    x0 = randInt(-4, 4);
  }
  const trace = solveDerivativeSlope({ a, b, c: x0 });
  return {
    inputs: { a, b, c: x0 },
    prompt: `Halla f'(${x0}) para ${formatQuadraticFx(a, b)}`,
    answer: trace.answer,
  };
}

/* ============================================================================
 * 2. Integral Visual — Sumas de Riemann (Punto Medio)
 * ========================================================================== */
function solveIntegralArea(inputs: MethodInputs): MethodTrace {
  const coeffA = clamp(Math.round(inputs.a), 0, 2);
  const coeffB = clamp(Math.round(inputs.b), 0, 10);
  const xStart = 0;
  const xEnd = clamp(Math.round(inputs.c ?? 3), 1, 5);
  const rawSlices = Math.round(inputs.d ?? 8);
  const slices = [4, 8, 16, 32].includes(rawSlices) ? rawSlices : clamp(rawSlices, 1, 64);

  const w = (xEnd - xStart) / slices;
  const rects: Array<{ x: number; w: number; h: number }> = [];
  let sum = 0;
  for (let i = 0; i < slices; i++) {
    const x = xStart + i * w;
    const mid = x + w / 2;
    const h = coeffA * mid * mid + coeffB;
    sum += w * h;
    rects.push({
      x: Number(x.toFixed(4)),
      w: Number(w.toFixed(4)),
      h: Number(h.toFixed(4)),
    });
  }

  const riemannSum = Number(sum.toFixed(2));
  const exactArea = Number(((coeffA * Math.pow(xEnd, 3)) / 3 + coeffB * xEnd).toFixed(2));
  const errorAbs = Number(Math.abs(exactArea - riemannSum).toFixed(3));

  const curvePoints: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= 32; i++) {
    const x = Number(((i * xEnd) / 32).toFixed(4));
    const y = Number((coeffA * x * x + coeffB).toFixed(4));
    curvePoints.push({ x, y });
  }

  const fnLabel =
    coeffA === 0
      ? `${coeffB}`
      : coeffB === 0
      ? `${coeffA === 1 ? '' : coeffA}x²`
      : `${coeffA === 1 ? '' : coeffA}x² + ${coeffB}`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: `Divide [0, ${xEnd}] en ${slices} rectángulos iguales`,
      narration: `El ancho de cada barra es Δx = (${xEnd} − 0) / ${slices} = ${formatEs(w, 3)}. Al aumentar el número de barras, la escalera se pega a la curva.`,
      expression: `Δx = ${xEnd} / ${slices} = ${formatEs(w, 3)}`,
      runningValue: Number(w.toFixed(3)),
      highlightKey: 'slices',
      visualData: { slices, w },
    },
    {
      index: 1,
      title: 'Suma de Riemann por punto medio',
      narration: `Evaluamos la altura f(x) en el centro de cada barra y sumamos todas las áreas. El exceso por un lado compensa el defecto por el otro.`,
      expression: `S_${slices} = Σ f(mᵢ)·Δx = ${formatEs(riemannSum)}`,
      runningValue: riemannSum,
      highlightKey: 'riemann',
      visualData: { riemannSum },
    },
    {
      index: 2,
      title: 'Antiderivada exacta (Teorema Fundamental)',
      narration: `La integral de ${coeffA}x² + ${coeffB} es (${coeffA}/3)x³ + ${coeffB}x. Evaluada de 0 a ${xEnd} da el área exacta.`,
      expression: `∫₀^${xEnd} (${fnLabel}) dx = ${formatEs(exactArea)}`,
      runningValue: exactArea,
      highlightKey: 'exact',
      visualData: { exactArea, errorAbs },
    },
    {
      index: 3,
      title: 'Precisión de la aproximación',
      narration: `Con ${slices} rectángulos de punto medio la diferencia frente al área exacta es de solo ${formatEs(errorAbs, 3)} unidades².`,
      expression: `|Exacta − S_${slices}| = ${formatEs(errorAbs, 3)}`,
      runningValue: exactArea,
      highlightKey: 'done',
      visualData: { errorAbs },
    },
  ];

  const visual: IntegralRiemannData = {
    kind: 'integral-riemann',
    coeffA,
    coeffB,
    xStart,
    xEnd,
    slices,
    riemannSum,
    exactArea,
    rects,
    curvePoints,
  };

  return {
    methodId: 'calc-integral-area',
    visualizer: 'integral-riemann',
    inputs: { a: coeffA, b: coeffB, c: xEnd, d: slices },
    problemText: `∫₀^${xEnd} (${fnLabel}) dx  (${slices} rect.)`,
    answer: exactArea,
    formattedAnswer: formatEs(exactArea),
    exactNote: `Suma de Riemann (${slices} rect.): ${formatEs(riemannSum)} · Error: ${formatEs(errorAbs, 3)}.`,
    steps,
    visual,
    visualSummary: { exactArea, riemannSum, slices, errorAbs },
  };
}

function generateIntegralArea(difficulty: Difficulty) {
  let a = 1;
  let b = 1;
  let xEnd = 3;
  const d = [4, 8, 16, 32][randInt(0, 3)];
  if (difficulty === 1) {
    a = 0;
    b = randInt(1, 6);
    xEnd = randInt(1, 4);
  } else if (difficulty === 2) {
    a = 1;
    b = randInt(0, 3);
    xEnd = 3;
  } else if (difficulty === 3) {
    a = [1, 2][randInt(0, 1)];
    b = randInt(0, 5);
    xEnd = [1, 2, 3][randInt(0, 2)];
  } else {
    a = randInt(1, 2);
    b = randInt(0, 10);
    xEnd = randInt(2, 5);
  }
  const trace = solveIntegralArea({ a, b, c: xEnd, d });
  return {
    inputs: { a, b, c: xEnd, d },
    prompt: `Área exacta ∫₀^${xEnd} (${a}x² + ${b}) dx`,
    answer: trace.answer,
  };
}

/* ============================================================================
 * 3. Pitágoras, Vectores 2D y Producto Escalar
 * ========================================================================== */
function solvePythagorasVectors(inputs: MethodInputs): MethodTrace {
  const ux = clamp(Math.round(inputs.a), -6, 6);
  const uy = clamp(Math.round(inputs.b), -6, 6);
  const vx = clamp(Math.round(inputs.c ?? 5), -6, 6);
  const vy = clamp(Math.round(inputs.d ?? 0), -6, 6);

  const rawNormU = Math.hypot(ux, uy);
  const rawNormV = Math.hypot(vx, vy);
  const normU = Number(rawNormU.toFixed(2));
  const normV = Number(rawNormV.toFixed(2));
  const dotProduct = ux * vx + uy * vy;
  const sumX = ux + vx;
  const sumY = uy + vy;

  let angleDeg = 0;
  if (rawNormU > 0 && rawNormV > 0) {
    const cosTheta = clamp(dotProduct / (rawNormU * rawNormV), -1, 1);
    angleDeg = Number(((Math.acos(cosTheta) * 180) / Math.PI).toFixed(1));
  }

  const relation =
    rawNormU === 0 || rawNormV === 0
      ? 'Vector nulo: el producto escalar siempre es 0.'
      : dotProduct === 0
      ? '¡Son perpendiculares (90°)! Su producto escalar es 0.'
      : dotProduct > 0
      ? `Ángulo agudo (${formatEs(angleDeg, 1)}°): apuntan hacia el mismo lado.`
      : `Ángulo obtuso (${formatEs(angleDeg, 1)}°): apuntan en direcciones opuestas.`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Magnitudes por el Teorema de Pitágoras',
      narration: `Cada vector forma la hipotenusa de un triángulo rectángulo con sus coordenadas.`,
      expression: `‖u‖ = √(${ux}² + ${uy}²) = ${formatEs(normU)} · ‖v‖ = √(${vx}² + ${vy}²) = ${formatEs(normV)}`,
      runningValue: normU,
      highlightKey: 'norms',
      visualData: { normU, normV },
    },
    {
      index: 1,
      title: 'Multiplica componentes y suma (producto escalar)',
      narration: `En vez de usar ángulos complicados, multiplicamos x con x y y con y: (${ux})·(${vx}) + (${uy})·(${vy}) = ${ux * vx} + ${uy * vy} = ${dotProduct}.`,
      expression: `u · v = (${ux})(${vx}) + (${uy})(${vy}) = ${dotProduct}`,
      runningValue: dotProduct,
      highlightKey: 'dot',
      visualData: { dotProduct },
    },
    {
      index: 2,
      title: 'Ángulo entre vectores',
      narration:
        rawNormU === 0 || rawNormV === 0
          ? 'Uno de los vectores es (0, 0), por lo que no hay dirección definida y tomamos 0° por convención.'
          : `Despejando cos(θ) = (u · v) / (‖u‖·‖v‖) obtenemos θ = ${formatEs(angleDeg, 1)}°. ${relation}`,
      expression: `θ = ${formatEs(angleDeg, 1)}°`,
      runningValue: angleDeg,
      highlightKey: 'angle',
      visualData: { angleDeg },
    },
    {
      index: 3,
      title: 'Vector suma (regla del paralelogramo)',
      narration: `Colocando v al final de u llegamos al vector suma (${sumX}, ${sumY}).`,
      expression: `u + v = (${sumX}, ${sumY})`,
      runningValue: dotProduct,
      highlightKey: 'done',
      visualData: { sumX, sumY },
    },
  ];

  const visual: PythagorasVectorData = {
    kind: 'pythagoras-vector',
    ux,
    uy,
    vx,
    vy,
    normU,
    normV,
    dotProduct,
    angleDeg,
    sumX,
    sumY,
  };

  return {
    methodId: 'geo-pythagoras-vectors',
    visualizer: 'pythagoras-vector',
    inputs: { a: ux, b: uy, c: vx, d: vy },
    problemText: `u=(${ux}, ${uy}) · v=(${vx}, ${vy})`,
    answer: dotProduct,
    formattedAnswer: formatEs(dotProduct, 0),
    exactNote: `‖u‖ = ${formatEs(normU)} · ‖v‖ = ${formatEs(normV)} · θ = ${formatEs(angleDeg, 1)}° · u+v = (${sumX}, ${sumY}).`,
    steps,
    visual,
    visualSummary: { normU, normV, dotProduct, angleDeg, sumX, sumY },
  };
}

function generatePythagorasVectors(difficulty: Difficulty) {
  const bound = difficulty <= 1 ? 3 : difficulty <= 2 ? 4 : difficulty <= 3 ? 5 : 6;
  const ux = randInt(-bound, bound);
  const uy = randInt(-bound, bound);
  const vx = randInt(-bound, bound);
  const vy = randInt(-bound, bound);
  const dot = ux * vx + uy * vy;
  return {
    inputs: { a: ux, b: uy, c: vx, d: vy },
    prompt: `Producto escalar u·v con u=(${ux},${uy}) y v=(${vx},${vy})`,
    answer: dot,
  };
}

/* ============================================================================
 * 4. Cuadráticas — Completar el Cuadrado Geométrico
 * ========================================================================== */
function solveQuadraticVisual(inputs: MethodInputs): MethodTrace {
  const b = clamp(Math.round(inputs.a), -12, 12);
  const c = clamp(Math.round(inputs.b), -24, 24);

  const halfB = b / 2;
  const halfBSquared = halfB * halfB;
  const rhsAfterComplete = halfBSquared - c;
  const discriminant = b * b - 4 * c;
  const hasRealRoots = discriminant >= 0;

  let root1: number | null = null;
  let root2: number | null = null;
  if (hasRealRoots) {
    const sqrtD = Math.sqrt(discriminant);
    const rA = (-b + sqrtD) / 2;
    const rB = (-b - sqrtD) / 2;
    root1 = Number(Math.max(rA, rB).toFixed(2));
    root2 = Number(Math.min(rA, rB).toFixed(2));
  }

  const answer = hasRealRoots && root1 !== null ? Number(root1.toFixed(2)) : 0;

  const bTerm = b === 0 ? '' : b > 0 ? ` + ${b}x` : ` − ${Math.abs(b)}x`;
  const cTerm = c === 0 ? '' : c > 0 ? ` + ${c}` : ` − ${Math.abs(c)}`;
  const eqText = `x²${bTerm}${cTerm} = 0`;

  const halfBSigned =
    halfB === 0 ? 'x' : halfB > 0 ? `(x + ${formatEs(halfB)})` : `(x − ${formatEs(Math.abs(halfB))})`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Parte el rectángulo bx en dos mitades iguales',
      narration: `Visualizamos x² como un cuadrado de lado x y partimos ${b}x en dos tiras de ancho b/2 = ${formatEs(halfB)} para colocarlas a los lados del cuadrado.`,
      expression: `x²${bTerm} = ${c === 0 ? '0' : `${-c}`}  ·  b/2 = ${formatEs(halfB)}`,
      runningValue: halfB,
      highlightKey: 'split',
      visualData: { b, c, halfB },
    },
    {
      index: 1,
      title: `Añade la esquina faltante (b/2)² = ${formatEs(halfBSquared)}`,
      narration: `Para cerrar el cuadrado grande falta una esquina de área (${formatEs(halfB)})² = ${formatEs(halfBSquared)}. La sumamos en ambos lados para mantener el equilibrio.`,
      expression: `${halfBSigned}² = ${formatEs(halfBSquared)} − (${c}) = ${formatEs(rhsAfterComplete)}`,
      runningValue: rhsAfterComplete,
      highlightKey: 'complete',
      visualData: { halfBSquared, rhsAfterComplete },
    },
    {
      index: 2,
      title: hasRealRoots ? 'Extrae la raíz cuadrada en ambos lados' : 'Discriminante negativo: sin raíces reales',
      narration: hasRealRoots
        ? `Como Δ = b² − 4c = ${discriminant} ≥ 0, el lado del cuadrado grande mide ±√${formatEs(rhsAfterComplete)} = ±${formatEs(Math.sqrt(rhsAfterComplete))}.`
        : `Como el área restante ${formatEs(rhsAfterComplete)} es negativa (Δ = ${discriminant} < 0), ningún número real al cuadrado puede igualarla.`,
      expression: hasRealRoots
        ? `x = ${formatEs(-halfB)} ± ${formatEs(Math.sqrt(rhsAfterComplete))}`
        : `Δ = ${discriminant} < 0 (raíces complejas)`,
      runningValue: discriminant,
      highlightKey: 'sqrt',
      visualData: { discriminant, hasRealRoots },
    },
    {
      index: 3,
      title: hasRealRoots ? `Raíces: x₁ = ${formatEs(root1!)} y x₂ = ${formatEs(root2!)}` : 'Resultado numérico de control: 0',
      narration: hasRealRoots
        ? `Sumando y restando desde el centro x = ${formatEs(-halfB)} encontramos las dos soluciones exactas. Reportamos la mayor raíz real: ${formatEs(root1!)}.`
        : `No existen cortes con el eje X en los reales (respuesta convencional 0).`,
      expression: hasRealRoots
        ? `x₁ = ${formatEs(root1!)}  ·  x₂ = ${formatEs(root2!)}`
        : 'Sin raíces reales',
      runningValue: answer,
      highlightKey: 'done',
      visualData: { root1, root2 },
    },
  ];

  const visual: QuadraticSquareData = {
    kind: 'quadratic-square',
    b,
    c,
    halfB,
    halfBSquared,
    rhsAfterComplete,
    discriminant,
    root1,
    root2,
    hasRealRoots,
  };

  return {
    methodId: 'alg-quadratic-visual',
    visualizer: 'quadratic-square',
    inputs: { a: b, b: c },
    problemText: eqText,
    answer,
    formattedAnswer: hasRealRoots && root1 !== null ? formatEs(root1) : 'Sin raíces reales',
    exactNote: hasRealRoots
      ? `Mayor raíz x₁ = ${formatEs(root1!)} · Menor raíz x₂ = ${formatEs(root2!)} · Δ = ${discriminant}.`
      : `Δ = ${discriminant} < 0 (sin soluciones reales; valor de respuesta 0).`,
    steps,
    visual,
    visualSummary: { halfB, halfBSquared, rhsAfterComplete, discriminant, root1, root2, hasRealRoots },
  };
}

function generateQuadraticVisual(difficulty: Difficulty) {
  if (difficulty <= 3) {
    // Generar raíces enteras limpias dentro del rango b ∈ [-12,12], c ∈ [-24,24]
    const lim = difficulty === 1 ? 4 : difficulty === 2 ? 5 : 6;
    for (let attempt = 0; attempt < 30; attempt++) {
      const r1 = randInt(-lim, lim);
      const r2 = randInt(-lim, lim);
      const b = -(r1 + r2);
      const c = r1 * r2;
      if (b >= -12 && b <= 12 && c >= -24 && c <= 24) {
        const trace = solveQuadraticVisual({ a: b, b: c });
        return {
          inputs: { a: b, b: c },
          prompt: `Mayor raíz real de ${trace.problemText}`,
          answer: trace.answer,
        };
      }
    }
  }
  const b = randInt(-12, 12);
  const c = randInt(-24, 24);
  const trace = solveQuadraticVisual({ a: b, b: c });
  return {
    inputs: { a: b, b: c },
    prompt: trace.visual.kind === 'quadratic-square' && trace.visual.hasRealRoots
      ? `Mayor raíz real de ${trace.problemText}`
      : `Mayor raíz real de ${trace.problemText} (0 si no hay)`,
    answer: trace.answer,
  };
}

/* ============================================================================
 * 5. Matrices 2×2 y Determinante como Área
 * ========================================================================== */
function solveMatrices2D(inputs: MethodInputs): MethodTrace {
  const a = clamp(Math.round(inputs.a), -5, 5);
  const b = clamp(Math.round(inputs.b), -5, 5);
  const c = clamp(Math.round(inputs.c ?? 0), -5, 5);
  const d = clamp(Math.round(inputs.d ?? 3), -5, 5);

  const mainDiag = a * d;
  const antiDiag = b * c;
  const determinant = mainDiag - antiDiag;
  const isFlipped = determinant < 0;
  const iHat: [number, number] = [a, c];
  const jHat: [number, number] = [b, d];

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Lee dónde aterrizan los vectores base î y ĵ',
      narration: `La primera columna dice a dónde va î = (${a}, ${c}) y la segunda columna dice a dónde va ĵ = (${b}, ${d}). Juntos deforman el cuadrado unitario en un paralelogramo.`,
      expression: `î' = (${a}, ${c}) · ĵ' = (${b}, ${d})`,
      runningValue: `det([[${a},${b}],[${c},${d}]])`,
      highlightKey: 'basis',
      visualData: { iHat, jHat },
    },
    {
      index: 1,
      title: 'Diagonal principal (a × d)',
      narration: `Multiplicamos los extremos de la diagonal principal: ${a} × ${d} = ${mainDiag}.`,
      expression: `a·d = (${a})·(${d}) = ${mainDiag}`,
      runningValue: mainDiag,
      highlightKey: 'main',
      visualData: { mainDiag },
    },
    {
      index: 2,
      title: 'Resta la diagonal secundaria (b × c)',
      narration: `Restamos el producto cruzado b·c = (${b})·(${c}) = ${antiDiag}. ¡Cuidado: siempre se RESTA, nunca se suma!`,
      expression: `det = ${mainDiag} − (${antiDiag}) = ${determinant}`,
      runningValue: determinant,
      highlightKey: 'det',
      visualData: { antiDiag, determinant },
    },
    {
      index: 3,
      title:
        determinant === 0
          ? 'Área colapsada: matriz no invertible'
          : isFlipped
          ? 'Orientación invertida (efecto espejo)'
          : 'Área escalada con orientación conservada',
      narration:
        determinant === 0
          ? 'El determinante es 0: el espacio se aplasta en una recta o un punto y la matriz no tiene inversa.'
          : isFlipped
          ? `El cuadrado unitario multiplica su área por ${Math.abs(determinant)} y además se voltea como un espejo.`
          : `El cuadrado unitario multiplica su área exactamente por ${determinant} sin voltearse.`,
      expression: `Área = |det| = ${Math.abs(determinant)}`,
      runningValue: determinant,
      highlightKey: 'done',
      visualData: { isFlipped, absArea: Math.abs(determinant) },
    },
  ];

  const visual: MatrixTransformData = {
    kind: 'matrix-transform',
    a,
    b,
    c,
    d,
    determinant,
    isFlipped,
    iHat,
    jHat,
  };

  return {
    methodId: 'calc-matrices-2d',
    visualizer: 'matrix-transform',
    inputs: { a, b, c, d },
    problemText: `det([[${a}, ${b}], [${c}, ${d}]])`,
    answer: determinant,
    formattedAnswer: formatEs(determinant, 0),
    exactNote: `Área firmada del paralelogramo = ${determinant}${isFlipped ? ' (espacio volteado)' : ''}.`,
    steps,
    visual,
    visualSummary: { determinant, isFlipped, iHat, jHat },
  };
}

function generateMatrices2D(difficulty: Difficulty) {
  const lim = difficulty <= 1 ? 2 : difficulty <= 2 ? 3 : difficulty <= 3 ? 4 : 5;
  const a = randInt(-lim, lim);
  const b = difficulty === 1 ? 0 : randInt(-lim, lim);
  const c = difficulty === 1 ? 0 : randInt(-lim, lim);
  const d = randInt(-lim, lim);
  const det = a * d - b * c;
  return {
    inputs: { a, b, c, d },
    prompt: `Determinante de [[${a}, ${b}], [${c}, ${d}]]`,
    answer: det,
  };
}

/* ============================================================================
 * 6. Círculo Unitario, Seno, Coseno y Radianes
 * ========================================================================== */
function toRadiansText(deg: number): string {
  const clean = Math.round(deg);
  if (clean === 0) return '0';
  const g = gcd(clean, 180);
  const num = clean / g;
  const den = 180 / g;
  if (den === 1) return num === 1 ? 'π' : `${num}π`;
  return num === 1 ? `π/${den}` : `${num}π/${den}`;
}

function getQuadrant(deg: number): 1 | 2 | 3 | 4 {
  const norm = ((deg % 360) + 360) % 360;
  if (norm <= 90) return 1;
  if (norm <= 180) return 2;
  if (norm <= 270) return 3;
  return 4;
}

function solveTrigonometry(inputs: MethodInputs): MethodTrace {
  const angleDeg = clamp(Math.round(inputs.a), 0, 360);
  const rad = (angleDeg * Math.PI) / 180;
  const rawCos = Math.cos(rad);
  const rawSin = Math.sin(rad);

  const cosVal = Math.abs(rawCos) < 1e-10 ? 0 : Number(rawCos.toFixed(4));
  const sinVal = Math.abs(rawSin) < 1e-10 ? 0 : Number(rawSin.toFixed(4));
  const tanVal =
    Math.abs(rawCos) < 1e-6 ? null : Number((rawSin / rawCos).toFixed(4));
  const quadrant = getQuadrant(angleDeg);
  const radiansText = toRadiansText(angleDeg);
  const answer = Number(sinVal.toFixed(2));

  const steps: TraceStep[] = [
    {
      index: 0,
      title: `Convierte ${angleDeg}° a radianes`,
      narration: `Como media vuelta son 180° = π rad, simplificamos la fracción ${angleDeg}/180 con su MCD para obtener el ángulo exacto.`,
      expression: `${angleDeg}° = ${angleDeg}·π/180 = ${radiansText} rad`,
      runningValue: radiansText,
      highlightKey: 'radians',
      visualData: { angleDeg, radiansText, quadrant },
    },
    {
      index: 1,
      title: `Proyección horizontal: cos(${angleDeg}°) = ${formatEs(cosVal, 4)}`,
      narration: `En el círculo de radio 1, el coseno es la sombra horizontal (coordenada X) del punto en el cuadrante ${quadrant}.`,
      expression: `x = cos(${radiansText}) = ${formatEs(cosVal, 4)}`,
      runningValue: cosVal,
      highlightKey: 'cos',
      visualData: { cosVal },
    },
    {
      index: 2,
      title: `Proyección vertical: sen(${angleDeg}°) = ${formatEs(sinVal, 4)}`,
      narration: `El seno es la altura vertical (coordenada Y). Redondeado a 2 decimales vale ${formatEs(answer, 2)}.`,
      expression: `y = sen(${radiansText}) = ${formatEs(sinVal, 4)}`,
      runningValue: answer,
      highlightKey: 'sin',
      visualData: { sinVal, answer },
    },
    {
      index: 3,
      title:
        tanVal === null
          ? 'Tangente indefinida (asíntota vertical)'
          : `Pendiente del radio: tan(${angleDeg}°) = ${formatEs(tanVal, 4)}`,
      narration:
        tanVal === null
          ? `En ${angleDeg}° el coseno es 0, por lo que no podemos dividir sen/cos: el rayo es completamente vertical.`
          : `La tangente mide la pendiente del rayo: sen/cos = ${formatEs(tanVal, 4)}.`,
      expression:
        tanVal === null
          ? `tan(${radiansText}) = indefinida`
          : `tan(${radiansText}) = ${formatEs(tanVal, 4)}`,
      runningValue: answer,
      highlightKey: 'done',
      visualData: { tanVal },
    },
  ];

  const visual: UnitCircleTrigData = {
    kind: 'unit-circle-trig',
    angleDeg,
    radiansText,
    cosVal,
    sinVal,
    tanVal,
    quadrant,
  };

  return {
    methodId: 'applied-trigonometry',
    visualizer: 'unit-circle-trig',
    inputs: { a: angleDeg, b: 0 },
    problemText: `sen(${angleDeg}°)  ·  ${radiansText}`,
    answer,
    formattedAnswer: formatEs(answer, 2),
    exactNote: `cos = ${formatEs(cosVal, 4)} · sen = ${formatEs(sinVal, 4)} · tan = ${tanVal === null ? '∞' : formatEs(tanVal, 4)} · Cuadrante ${quadrant}.`,
    steps,
    visual,
    visualSummary: { angleDeg, radiansText, cosVal, sinVal, tanVal, quadrant },
  };
}

function generateTrigonometry(difficulty: Difficulty) {
  const byDiff: Record<Difficulty, number[]> = {
    1: [0, 30, 90, 180, 270],
    2: [0, 30, 45, 60, 90, 180, 270, 360],
    3: [30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330],
    4: [15, 30, 45, 60, 75, 120, 135, 150, 210, 240, 270, 300, 330],
    5: Array.from({ length: 24 }, (_, i) => i * 15),
  };
  const choices = byDiff[difficulty];
  const angle = choices[randInt(0, choices.length - 1)];
  const trace = solveTrigonometry({ a: angle, b: 0 });
  return {
    inputs: { a: angle, b: 0 },
    prompt: `Halla sen(${angle}°) redondeado a 2 decimales`,
    answer: trace.answer,
  };
}

/* ============================================================================
 * Exportación de los 6 métodos del pilar Cálculo y Geometría
 * ========================================================================== */
export const CALCULUS_METHODS: MathMethodDefinition[] = [
  {
    id: 'calc-derivative-slope',
    pillar: 'calculus',
    name: 'Derivada Visual (Pendiente Tangente)',
    shortName: 'Derivada',
    tagline: 'Descubre la velocidad exacta de cambio de una parábola en cualquier instante x₀.',
    difficulty: 3,
    everydayScore: 4,
    visualizer: 'derivative-slope',
    inputSpecs: [
      { key: 'a', label: 'Coeficiente a (ax²)', min: -3, max: 3, defaultValue: 1 },
      { key: 'b', label: 'Coeficiente b (bx)', min: -6, max: 6, defaultValue: 0 },
      { key: 'c', label: 'Punto x₀', min: -4, max: 4, defaultValue: 2 },
    ],
    presets: [
      { label: 'x² en x = 2 (m = 4)', inputs: { a: 1, b: 0, c: 2 } },
      { label: '−x² + 4x en x = 2 (cumbre)', inputs: { a: -1, b: 4, c: 2 } },
      { label: '2x² − 3x en x = 1', inputs: { a: 2, b: -3, c: 1 } },
      { label: 'x² + 2x en x = −1 (valle)', inputs: { a: 1, b: 2, c: -1 } },
    ],
    whenToUse: [
      'Encontrar máximos, mínimos y puntos de equilibrio en economía, física o diseño.',
      'Medir velocidad instantánea a partir de una función de posición.',
      'Entender la derivada como una lupa que hace recta cualquier curva.',
    ],
    mentalTrigger: "Para ax² + bx, la pendiente instantánea es siempre 2ax + b.",
    formulaCard: "f(x) = ax² + bx  ⇒  f'(x) = 2ax + b",
    proTips: [
      'Cuando f\'(x₀) = 0 la tangente es horizontal: acabas de hallar el vértice (máximo o mínimo).',
      'El signo de a decide si la parábola sonríe (mínimo) o está invertida (máximo).',
    ],
    schoolComparison: {
      schoolTitle: 'Límite formal con h → 0 en cada ejercicio',
      schoolSteps: [
        'Expandir a(x+h)² + b(x+h) − (ax² + bx).',
        'Factorizar h y evaluar cuando h tiende a 0.',
      ],
      schoolCognitiveLoad: 'Abstraer el álgebra sin ver nunca la recta tangente moviéndose.',
      numeraAdvantage: 'Ves la parábola, el punto (x₀, y₀) y la pendiente f\'(x₀) en una sola mirada.',
      mentalStepsSaved: 'Calcula cualquier pendiente cuadrática en un paso mental.',
    },
    solve: solveDerivativeSlope,
    generateProblem: generateDerivativeSlope,
  },
  {
    id: 'calc-integral-area',
    pillar: 'calculus',
    name: 'Integral Visual (Sumas de Riemann)',
    shortName: 'Integral',
    tagline: 'Atrapa el área bajo la curva con rectángulos y compárala con la integral exacta.',
    difficulty: 4,
    everydayScore: 3,
    visualizer: 'integral-riemann',
    inputSpecs: [
      { key: 'a', label: 'Coeficiente a (ax²)', min: 0, max: 2, defaultValue: 1 },
      { key: 'b', label: 'Constante b', min: 0, max: 10, defaultValue: 1 },
      { key: 'c', label: 'Límite xEnd', min: 1, max: 5, defaultValue: 3 },
      {
        key: 'd',
        label: 'Rectángulos',
        min: 4,
        max: 32,
        step: 1,
        defaultValue: 8,
        options: [
          { value: 4, label: '4 rect.' },
          { value: 8, label: '8 rect.' },
          { value: 16, label: '16 rect.' },
          { value: 32, label: '32 rect.' },
        ],
      },
    ],
    presets: [
      { label: '∫₀³ (x² + 1) dx = 12', inputs: { a: 1, b: 1, c: 3, d: 8 } },
      { label: '∫₀³ x² dx = 9', inputs: { a: 1, b: 0, c: 3, d: 16 } },
      { label: '∫₀⁴ 3 dx = 12 (rectángulo)', inputs: { a: 0, b: 3, c: 4, d: 4 } },
      { label: '∫₀² (2x² + 1) dx', inputs: { a: 2, b: 1, c: 2, d: 32 } },
    ],
    whenToUse: [
      'Calcular distancia recorrida a partir de una gráfica de velocidad.',
      'Medir áreas curvas, energía acumulada o probabilidades continuas.',
      'Comprender cómo las sumas finitas convergen a la integral definida.',
    ],
    mentalTrigger: '∫₀ˣ (ax² + b) dt = (a·x³)/3 + b·x.',
    formulaCard: '∫₀ˣ (ax² + b) dt = a·x³/3 + b·x',
    proTips: [
      'El punto medio converge mucho más rápido que los extremos izquierdo o derecho.',
      'Si a = 0 el área es simplemente un rectángulo de base xEnd y altura b.',
    ],
    schoolComparison: {
      schoolTitle: 'Integrar de memoria sin visualizar el área',
      schoolSteps: [
        'Aplicar mecánicamente "suma 1 al exponente y divide" sin ver qué representa.',
      ],
      schoolCognitiveLoad: 'Cuesta conectar la antiderivada con el área real bajo la curva.',
      numeraAdvantage: 'Observas cómo 4, 8, 16 y 32 barras convergen al número exacto.',
      mentalStepsSaved: 'Intuición geométrica real del Teorema Fundamental del Cálculo.',
    },
    solve: solveIntegralArea,
    generateProblem: generateIntegralArea,
  },
  {
    id: 'geo-pythagoras-vectors',
    pillar: 'calculus',
    name: 'Pitágoras, Vectores 2D y Producto Escalar',
    shortName: 'Vectores 2D',
    tagline: 'Mide longitudes, ángulos y alineación entre dos vectores en un solo producto mental.',
    difficulty: 2,
    everydayScore: 4,
    visualizer: 'pythagoras-vector',
    inputSpecs: [
      { key: 'a', label: 'ux', min: -6, max: 6, defaultValue: 3 },
      { key: 'b', label: 'uy', min: -6, max: 6, defaultValue: 4 },
      { key: 'c', label: 'vx', min: -6, max: 6, defaultValue: 5 },
      { key: 'd', label: 'vy', min: -6, max: 6, defaultValue: 0 },
    ],
    presets: [
      { label: 'Clásico (3,4) · (5,0) = 15', inputs: { a: 3, b: 4, c: 5, d: 0 } },
      { label: 'Perpendiculares (2,3) · (−3,2) = 0', inputs: { a: 2, b: 3, c: -3, d: 2 } },
      { label: 'Opuestos (4,0) · (−4,0) = −16', inputs: { a: 4, b: 0, c: -4, d: 0 } },
      { label: 'Paralelos (1,2) · (2,4) = 10', inputs: { a: 1, b: 2, c: 2, d: 4 } },
    ],
    whenToUse: [
      'Detectar al instante si dos vectores son perpendiculares (u·v = 0).',
      'Programar videojuegos, física 2D, iluminación e inteligencia artificial (similitud coseno).',
      'Calcular distancias y diagonales mediante Pitágoras.',
    ],
    mentalTrigger: 'u·v = ux·vx + uy·vy · 0 → 90° · positivo → mismo lado · negativo → opuestos.',
    formulaCard: 'u·v = ux·vx + uy·vy = ‖u‖·‖v‖·cos(θ)',
    proTips: [
      'Reconoce la terna pitagórica (3, 4, 5): si ux=±3 y uy=±4, ‖u‖ siempre es 5.',
      'El signo del producto escalar te dice inmediatamente si el ángulo es agudo (>0), recto (=0) u obtuso (<0).',
    ],
    schoolComparison: {
      schoolTitle: 'Trigonometría pesada para saber cómo se relacionan dos flechas',
      schoolSteps: [
        'Hallar ambos ángulos polares con arcotangente y restarlos.',
      ],
      schoolCognitiveLoad: 'Demasiados pasos para una pregunta tan simple como "¿apuntan igual?".',
      numeraAdvantage: 'Dos multiplicaciones y una suma te revelan alineación, proyección y ángulo.',
      mentalStepsSaved: 'Sustituye arcotangentes por aritmética elemental.',
    },
    solve: solvePythagorasVectors,
    generateProblem: generatePythagorasVectors,
  },
  {
    id: 'alg-quadratic-visual',
    pillar: 'calculus',
    name: 'Cuadráticas — Completar el Cuadrado Geométrico',
    shortName: 'Cuadráticas',
    tagline: 'Resuelve x² + bx + c = 0 cerrando un cuadrado físico en lugar de memorizar a ciegas.',
    difficulty: 3,
    everydayScore: 4,
    visualizer: 'quadratic-square',
    inputSpecs: [
      { key: 'a', label: 'Coeficiente b (x² + bx + c)', min: -12, max: 12, defaultValue: 6 },
      { key: 'b', label: 'Término c', min: -24, max: 24, defaultValue: -7 },
    ],
    presets: [
      { label: 'x² + 6x − 7 = 0 (1, −7)', inputs: { a: 6, b: -7 } },
      { label: 'x² − 4x − 5 = 0 (5, −1)', inputs: { a: -4, b: -5 } },
      { label: 'x² − 6x + 9 = 0 (doble 3)', inputs: { a: -6, b: 9 } },
      { label: 'x² + 2x + 5 = 0 (sin reales)', inputs: { a: 2, b: 5 } },
    ],
    whenToUse: [
      'Resolver parábolas, trayectorias y problemas de área sin olvidar la fórmula general.',
      'Encontrar rápido el vértice de una cuadrática: está siempre en x = −b/2.',
      'Verificar raíces con Vieta: suman −b y multiplican c.',
    ],
    mentalTrigger: '(x + b/2)² = (b/2)² − c  ⇒  x = −b/2 ± √((b/2)² − c).',
    formulaCard: 'x = −b/2 ± √((b/2)² − c)  ·  Vieta: r₁+r₂ = −b, r₁·r₂ = c',
    proTips: [
      'Con b par, completar el cuadrado es diez veces más rápido que la fórmula (−b ± √(b²−4ac))/2a.',
      'Comprueba tus raíces en 2 segundos: su suma debe ser −b y su producto c.',
    ],
    schoolComparison: {
      schoolTitle: 'Recitar la fórmula cuadrática de memoria',
      schoolSteps: [
        'Calcular b², multiplicar 4·a·c, restar, sacar raíz y dividir entre 2a.',
      ],
      schoolCognitiveLoad: 'Fácil fallar un signo en −4ac o olvidar el denominador 2a.',
      numeraAdvantage: 'Mueves un cuadrado literal: entiendes de dónde nace la fórmula en 10 segundos.',
      mentalStepsSaved: 'Reduce números a la mitad antes de elevar al cuadrado.',
    },
    solve: solveQuadraticVisual,
    generateProblem: generateQuadraticVisual,
  },
  {
    id: 'calc-matrices-2d',
    pillar: 'calculus',
    name: 'Matrices 2×2 y Determinante como Área',
    shortName: 'Matrices 2×2',
    tagline: 'Visualiza una matriz como una transformación del plano y su determinante como el área nueva.',
    difficulty: 3,
    everydayScore: 3,
    visualizer: 'matrix-transform',
    inputSpecs: [
      { key: 'a', label: 'a (fila 1, col 1)', min: -5, max: 5, defaultValue: 2 },
      { key: 'b', label: 'b (fila 1, col 2)', min: -5, max: 5, defaultValue: 1 },
      { key: 'c', label: 'c (fila 2, col 1)', min: -5, max: 5, defaultValue: 0 },
      { key: 'd', label: 'd (fila 2, col 2)', min: -5, max: 5, defaultValue: 3 },
    ],
    presets: [
      { label: 'Escala + cizalla (det = 6)', inputs: { a: 2, b: 1, c: 0, d: 3 } },
      { label: 'Reflexión espejo (det = −1)', inputs: { a: -1, b: 0, c: 0, d: 1 } },
      { label: 'Rotación 90° (det = 1)', inputs: { a: 0, b: -1, c: 1, d: 0 } },
      { label: 'Singular / aplastada (det = 0)', inputs: { a: 2, b: 4, c: 1, d: 2 } },
    ],
    whenToUse: [
      'Saber al instante si un sistema 2×2 tiene solución única (det ≠ 0).',
      'Entender gráficos 2D/3D, rotaciones, escalados y cambios de coordenadas.',
      'Detectar transformaciones que invierten la orientación (det < 0).',
    ],
    mentalTrigger: 'Diagonal principal menos diagonal secundaria: a·d − b·c.',
    formulaCard: 'det([[a,b],[c,d]]) = a·d − b·c',
    proTips: [
      'Nunca sumes a·d + b·c: la resta es lo que mide el área real del paralelogramo.',
      'Si una fila o columna es múltiplo de otra, el determinante es 0 de inmediato.',
    ],
    schoolComparison: {
      schoolTitle: 'Fórmula mecánica sin sentido espacial',
      schoolSteps: [
        'Multiplicar en cruz cuatro números sin saber qué significa el resultado ni su signo.',
      ],
      schoolCognitiveLoad: 'Se olvida por qué det = 0 impide invertir la matriz.',
      numeraAdvantage: 'Ves el paralelogramo crecer, encogerse, voltearse o colapsar en vivo.',
      mentalStepsSaved: 'Entendimiento geométrico instantáneo del álgebra lineal.',
    },
    solve: solveMatrices2D,
    generateProblem: generateMatrices2D,
  },
  {
    id: 'applied-trigonometry',
    pillar: 'calculus',
    name: 'Círculo Unitario, Seno, Coseno y Radianes',
    shortName: 'Trigonometría',
    tagline: 'Lee seno, coseno, tangente y radianes como coordenadas vivas en el círculo de radio 1.',
    difficulty: 2,
    everydayScore: 4,
    visualizer: 'unit-circle-trig',
    inputSpecs: [
      {
        key: 'a',
        label: 'Ángulo (°)',
        min: 0,
        max: 360,
        defaultValue: 30,
        hint: 'Prueba 30, 45, 60, 90, 120, 180, 270',
      },
    ],
    presets: [
      { label: '30° (π/6 · sen = 0,5)', inputs: { a: 30, b: 0 } },
      { label: '45° (π/4 · √2/2)', inputs: { a: 45, b: 0 } },
      { label: '60° (π/3 · √3/2)', inputs: { a: 60, b: 0 } },
      { label: '180° (π · sen = 0)', inputs: { a: 180, b: 0 } },
    ],
    whenToUse: [
      'Convertir ángulos notables entre grados y fracciones exactas de π.',
      'Visualizar señales, ondas, rotaciones y pendientes circulares.',
      'Recordar los signos de sen, cos y tan en los cuatro cuadrantes sin tablas.',
    ],
    mentalTrigger: 'Coseno = horizontal (X), Seno = vertical (Y), Tangente = pendiente (Y/X).',
    formulaCard: 'cos²θ + sen²θ = 1  ·  tan θ = sen θ / cos θ  ·  rad = θ·π/180',
    proTips: [
      'Truco de la raíz para 0°, 30°, 45°, 60°, 90°: sen = √0/2, √1/2, √2/2, √3/2, √4/2.',
      'En 90° y 270° el coseno es 0, así que la tangente es indefinida.',
    ],
    schoolComparison: {
      schoolTitle: 'Memorizar una tabla estática de razones trigonométricas',
      schoolSteps: [
        'Aprender de memoria fracciones con raíces para cada ángulo sin ver su simetría.',
      ],
      schoolCognitiveLoad: 'Confusion frecuente entre signos en cuadrantes II, III y IV.',
      numeraAdvantage: 'Un solo punto en el círculo unitario te da x = cos, y = sen y la fracción exacta de π.',
      mentalStepsSaved: 'Reemplaza la memorización de tablas por simetría visual.',
    },
    solve: solveTrigonometry,
    generateProblem: generateTrigonometry,
  },
];
