import type {
  CubeRootGeoData,
  Difficulty,
  MathMethodDefinition,
  MethodInputs,
  MethodTrace,
  SquareRootGeoData,
  TraceStep,
} from '../types/math';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatEs(n: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4 }).format(n);
}

function solveSquare(n: number): MethodTrace {
  const exactResult = n * n;

  // Special Vedic trick: ending in 5 (e.g. 45^2 -> 4*5 | 25 = 2025)
  const endsIn5 = n >= 15 && Math.abs(n) % 10 === 5;

  if (endsIn5) {
    const prefix = Math.floor(Math.abs(n) / 10);
    const nextPrefix = prefix + 1;
    const headProduct = prefix * nextPrefix;
    const base = prefix * 10;
    const offset = 5;
    const baseSquare = base * base;
    const remainder = exactResult - baseSquare;
    const formulaLabel = `${n}² = [${prefix} × ${nextPrefix}] | 25 = ${exactResult}`;

    const steps: TraceStep[] = [
      {
        index: 0,
        title: 'Reconoce el patrón mágico terminado en 5',
        narration: `Todo número terminado en 5 tiene un cuadrado que SIEMPRE termina en 25. Separamos el prefijo ${prefix} del dígito 5.`,
        expression: `${n} = ${prefix} | 5`,
        runningValue: '…25',
        highlightKey: 'intro',
        visualData: { prefix, endsIn5: true },
      },
      {
        index: 1,
        title: `Multiplica ${prefix} por el número siguiente (${nextPrefix})`,
        narration: `Aplicamos la regla n × (n + 1): ${prefix} × ${nextPrefix} = ${headProduct}.`,
        expression: `${prefix} × ${nextPrefix} = ${headProduct}`,
        runningValue: `${headProduct} | 25`,
        highlightKey: 'prefix',
        visualData: { prefix, nextPrefix, headProduct },
      },
      {
        index: 2,
        title: 'Pega "25" al final',
        narration: `Unimos ${headProduct} con 25 y obtenemos exactamente ${exactResult}. (También coincide con la identidad geométrica ${base}² + 2·${base}·5 + 5² = ${baseSquare} + ${remainder} = ${exactResult}.)`,
        expression: formulaLabel,
        runningValue: exactResult,
        highlightKey: 'done',
        visualData: { result: exactResult },
      },
    ];

    const visual: SquareRootGeoData = {
      kind: 'square-root-geo',
      mode: 'square',
      input: n,
      base,
      offset,
      baseSquare,
      remainder,
      result: exactResult,
      exactResult,
      isExact: true,
      formulaLabel,
    };

    return {
      methodId: 'adv-squares-roots',
      visualizer: 'square-root-geo',
      inputs: { a: n, b: 0 },
      problemText: `${n}²`,
      answer: exactResult,
      formattedAnswer: formatEs(exactResult),
      exactNote: `Truco de terminados en 5: ${prefix} × ${nextPrefix} = ${headProduct}, seguido de 25.`,
      steps,
      visual,
      visualSummary: { mode: 'square', endsIn5: true, base, offset, result: exactResult },
    };
  }

  // General case: nearest multiple of 10 (or 100 if very close for >= 100)
  const near10 = Math.round(n / 10) * 10;
  const near100 = Math.round(n / 100) * 100;
  const base =
    n >= 100 && Math.abs(n - near100) <= 10 && Math.abs(n - near100) < Math.abs(n - near10) * 2
      ? near100
      : near10;
  const offset = n - base;
  const baseSquare = base * base;
  const crossTerm = 2 * base * offset;
  const offsetSquare = offset * offset;
  const remainder = crossTerm + offsetSquare;

  const sign = offset >= 0 ? '+' : '−';
  const absOff = Math.abs(offset);
  const formulaLabel =
    offset === 0
      ? `${n}² = ${exactResult}`
      : `(${base} ${sign} ${absOff})² = ${base}² ${sign} 2·${base}·${absOff} + ${absOff}²`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: `Elige la base redonda cercana: ${base}`,
      narration: `Expresamos ${n} como (${base} ${sign} ${absOff}). Geométricamente es un cuadrado de lado ${base} al que ajustamos dos franjas y una esquinita.`,
      expression: `${n}² = (${base} ${sign} ${absOff})²`,
      runningValue: baseSquare,
      highlightKey: 'intro',
      visualData: { base, offset },
    },
    {
      index: 1,
      title: 'Calcula el cuadrado principal',
      narration: `El núcleo redondo es muy fácil: ${base}² = ${baseSquare}.`,
      expression: `${base}² = ${baseSquare}`,
      runningValue: baseSquare,
      highlightKey: 'base',
      visualData: { baseSquare },
    },
    {
      index: 2,
      title: offset === 0 ? 'Sin ajuste adicional' : `Ajusta las dos franjas (${sign}${Math.abs(crossTerm)}) y la esquina (+${offsetSquare})`,
      narration:
        offset === 0
          ? `${n} ya es un múltiplo redondo, así que no hay nada que ajustar.`
          : `Las dos franjas laterales aportan ${crossTerm >= 0 ? `+${crossTerm}` : `−${Math.abs(crossTerm)}`} (2 × ${base} × ${offset}) y la esquina cuadrada aporta +${offsetSquare} (${absOff}²).`,
      expression:
        offset === 0
          ? `${baseSquare}`
          : `${baseSquare} ${crossTerm >= 0 ? '+' : '−'} ${Math.abs(crossTerm)} + ${offsetSquare} = ${exactResult}`,
      runningValue: exactResult,
      highlightKey: 'done',
      visualData: { crossTerm, offsetSquare, result: exactResult },
    },
  ];

  const visual: SquareRootGeoData = {
    kind: 'square-root-geo',
    mode: 'square',
    input: n,
    base,
    offset,
    baseSquare,
    remainder,
    result: exactResult,
    exactResult,
    isExact: true,
    formulaLabel,
  };

  return {
    methodId: 'adv-squares-roots',
    visualizer: 'square-root-geo',
    inputs: { a: n, b: 0 },
    problemText: `${n}²`,
    answer: exactResult,
    formattedAnswer: formatEs(exactResult),
    steps,
    visual,
    visualSummary: { mode: 'square', base, offset, result: exactResult },
  };
}

function solveSqrt(n: number): MethodTrace {
  const safeN = Math.max(0, n);
  const exactRaw = Math.sqrt(safeN);
  const base = Math.floor(exactRaw);
  const baseSquare = base * base;
  const remainder = safeN - baseSquare;
  const isExact = remainder === 0;

  const exactRounded = isExact ? base : Number(exactRaw.toFixed(2));
  const linearApprox =
    isExact || base === 0
      ? base
      : Number((base + remainder / (2 * base)).toFixed(2));

  const formulaLabel = isExact
    ? `√${safeN} = ${base} (exacta)`
    : `√${safeN} ≈ ${base} + ${remainder} / (2·${base}) ≈ ${formatEs(linearApprox)}`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Encuentra el mayor cuadrado perfecto interior',
      narration: `Buscamos el cuadrado más grande que quepa dentro de ${safeN}. Como ${base}² = ${baseSquare} y ${base + 1}² = ${(base + 1) * (base + 1)}, nuestra base entera es ${base}.`,
      expression: `${base}² = ${baseSquare} ≤ ${safeN} < ${(base + 1) * (base + 1)}`,
      runningValue: base,
      highlightKey: 'base',
      visualData: { base, baseSquare, remainder },
    },
  ];

  if (isExact) {
    steps.push({
      index: 1,
      title: '¡Cuadrado perfecto exacto!',
      narration: `No sobra nada (resto 0). La raíz cuadrada exacta de ${safeN} es ${base}.`,
      expression: `√${safeN} = ${base}`,
      runningValue: base,
      highlightKey: 'done',
      visualData: { result: base, isExact: true },
    });
  } else {
    steps.push(
      {
        index: 1,
        title: `Calcula el área sobrante en forma de L`,
        narration: `Al quitar el cuadrado ${base}×${base} (${baseSquare}), nos sobra un área de ${remainder} unidades.`,
        expression: `${safeN} − ${baseSquare} = ${remainder}`,
        runningValue: `${remainder} restante`,
        highlightKey: 'remainder',
        visualData: { remainder },
      },
      {
        index: 2,
        title: 'Aproximación lineal / babilónica',
        narration: `Repartimos esa área ${remainder} sobre los dos lados del cuadrado (2 × ${base} = ${2 * base}): ${base} + ${remainder}/${2 * base} ≈ ${formatEs(linearApprox)}. El valor real redondeado a 2 decimales es ${formatEs(exactRounded)}.`,
        expression: `${base} + ${remainder} / ${2 * base} ≈ ${formatEs(linearApprox)}  (real ≈ ${formatEs(exactRounded)})`,
        runningValue: exactRounded,
        highlightKey: 'done',
        visualData: { linearApprox, exactRounded },
      }
    );
  }

  const visual: SquareRootGeoData = {
    kind: 'square-root-geo',
    mode: 'sqrt',
    input: safeN,
    base,
    offset: 0,
    baseSquare,
    remainder,
    result: linearApprox,
    exactResult: Number(exactRaw.toFixed(4)),
    isExact,
    formulaLabel,
  };

  return {
    methodId: 'adv-squares-roots',
    visualizer: 'square-root-geo',
    inputs: { a: safeN, b: 1 },
    problemText: `√${safeN}`,
    answer: exactRounded,
    formattedAnswer: formatEs(exactRounded),
    exactNote: isExact
      ? 'Cuadrado perfecto exacto.'
      : `Aproximación lineal: ${formatEs(linearApprox)} · Valor real: ${formatEs(exactRounded)}.`,
    steps,
    visual,
    visualSummary: {
      mode: 'sqrt',
      base,
      remainder,
      isExact,
      linearApprox,
      exactRounded,
    },
  };
}

function solveSquaresAndRoots(inputs: MethodInputs): MethodTrace {
  const n = Math.round(inputs.a);
  const mode = Math.round(inputs.b) === 1 ? 1 : 0;
  return mode === 1 ? solveSqrt(n) : solveSquare(n);
}

function generateSquaresAndRoots(difficulty: Difficulty) {
  const isSqrt = difficulty >= 2 && Math.random() > 0.5;
  if (!isSqrt) {
    let n: number;
    if (difficulty === 1) n = [15, 25, 35, 19, 21][randInt(0, 4)];
    else if (difficulty === 2) n = randInt(12, 49);
    else if (difficulty === 3) n = randInt(32, 79);
    else if (difficulty === 4) n = randInt(51, 99);
    else n = randInt(81, 149);
    return { inputs: { a: n, b: 0 }, prompt: `${n}²`, answer: n * n };
  }

  // Square root mode
  if (difficulty <= 3) {
    const root = difficulty === 2 ? randInt(4, 12) : randInt(8, 22);
    const n = root * root;
    return { inputs: { a: n, b: 1 }, prompt: `√${n}`, answer: root };
  }
  const n = difficulty === 4 ? randInt(50, 260) : randInt(150, 625);
  return {
    inputs: { a: n, b: 1 },
    prompt: `√${n}`,
    answer: Number(Math.sqrt(n).toFixed(2)),
  };
}

/* ============================================================================
 * 2. Raíz Cúbica Mental Instantánea
 * ========================================================================== */
const CUBE_LAST_DIGIT_MAP: Record<number, number> = {
  0: 0,
  1: 1,
  2: 8,
  3: 7,
  4: 4,
  5: 5,
  6: 6,
  7: 3,
  8: 2,
  9: 9,
};

function solveCubeRoot(inputs: MethodInputs): MethodTrace {
  const n = Math.max(1, Math.min(999999, Math.round(inputs.a)));
  const millionsOrThousandsGroup = Math.floor(n / 1000);
  const lastDigit = n % 10;
  const mappedLastDigit = CUBE_LAST_DIGIT_MAP[lastDigit];

  // Find largest integer tensDigit such that tensDigit^3 <= millionsOrThousandsGroup
  let tensDigit = 0;
  while ((tensDigit + 1) ** 3 <= millionsOrThousandsGroup) {
    tensDigit++;
  }

  const estimate = tensDigit * 10 + mappedLastDigit;
  const rawCbrt = Math.cbrt(n);
  const roundedInt = Math.round(rawCbrt);
  const isExact = roundedInt ** 3 === n;
  const exactResult = isExact ? roundedInt : Number(rawCbrt.toFixed(4));
  const answer = isExact ? roundedInt : Number(rawCbrt.toFixed(2));

  // One step of Newton-Raphson for cube root: x1 = (2*x0 + n / x0^2) / 3
  const x0 = isExact
    ? roundedInt
    : estimate > 0 && Math.abs(estimate - rawCbrt) <= 20
    ? estimate
    : Math.max(1, roundedInt);
  const newtonRefined = isExact
    ? roundedInt
    : Number(((2 * x0 + n / (x0 * x0)) / 3).toFixed(4));

  const nextTens = tensDigit + 1;
  const isFlipPair =
    lastDigit === 2 || lastDigit === 3 || lastDigit === 7 || lastDigit === 8;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Separa el bloque de los miles',
      narration: `Cortamos las 3 últimas cifras de ${formatEs(n)}: a la izquierda queda ${millionsOrThousandsGroup} y la última cifra es ${lastDigit}.`,
      expression: `${millionsOrThousandsGroup} | ${String(n % 1000).padStart(3, '0')}`,
      runningValue: `${millionsOrThousandsGroup} y última cifra ${lastDigit}`,
      highlightKey: 'split',
      visualData: { millionsOrThousandsGroup, lastDigit },
    },
    {
      index: 1,
      title: `Decenas: busca el cubo ≤ ${millionsOrThousandsGroup}`,
      narration: `Como ${tensDigit}³ = ${tensDigit ** 3} ≤ ${millionsOrThousandsGroup} < ${nextTens ** 3} = ${nextTens}³, la cifra de las decenas es ${tensDigit}.`,
      expression: `${tensDigit}³ = ${tensDigit ** 3} ≤ ${millionsOrThousandsGroup} < ${nextTens}³ = ${nextTens ** 3}`,
      runningValue: `Decena: ${tensDigit}`,
      highlightKey: 'tens',
      visualData: { tensDigit, lowCube: tensDigit ** 3, highCube: nextTens ** 3 },
    },
    {
      index: 2,
      title: `Unidades: traduce la última cifra (${lastDigit} → ${mappedLastDigit})`,
      narration: isFlipPair
        ? `¡Truco espejo de los cubos! El 2↔8 y el 3↔7 se intercambian (${lastDigit} → ${mappedLastDigit}). Junto a la decena ${tensDigit} obtenemos ${estimate}.`
        : `La mayoría de dígitos se mantienen idénticos en su cubo: ${lastDigit}³ termina en ${lastDigit} (${lastDigit} → ${mappedLastDigit}). Así formamos ${estimate}.`,
      expression: `${lastDigit} → ${mappedLastDigit}  ⇒  estimación = ${estimate}`,
      runningValue: estimate,
      highlightKey: 'units',
      visualData: { lastDigit, mappedLastDigit, estimate },
    },
  ];

  if (isExact) {
    steps.push({
      index: 3,
      title: '¡Cubo perfecto exacto!',
      narration: `Comprobamos: ${roundedInt}³ = ${formatEs(n)}. ¡Raíz cúbica exacta instantánea!`,
      expression: `∛${formatEs(n)} = ${roundedInt}`,
      runningValue: roundedInt,
      highlightKey: 'done',
      visualData: { exactResult, isExact: true },
    });
  } else {
    steps.push({
      index: 3,
      title: 'Refina con 1 paso de Newton-Raphson',
      narration: `${formatEs(n)} no es un cubo perfecto (${estimate}³ = ${formatEs(estimate ** 3)}). Aplicando un solo paso de Newton desde x₀ = ${x0}: (2·${x0} + ${n}/${x0}²) ÷ 3 ≈ ${formatEs(newtonRefined)}. El valor real es ≈ ${formatEs(exactResult)}.`,
      expression: `x₁ = (2·${x0} + ${n}/${x0 * x0}) ÷ 3 ≈ ${formatEs(newtonRefined)}  (real ≈ ${formatEs(exactResult)})`,
      runningValue: answer,
      highlightKey: 'done',
      visualData: { x0, newtonRefined, exactResult, isExact: false },
    });
  }

  const visual: CubeRootGeoData = {
    kind: 'cube-root-geo',
    input: n,
    millionsOrThousandsGroup,
    lastDigit,
    mappedLastDigit,
    tensDigit,
    estimate,
    exactResult,
    isExact,
    newtonRefined,
  };

  return {
    methodId: 'adv-cube-root',
    visualizer: 'cube-root-geo',
    inputs: { a: n, b: 0 },
    problemText: `∛${formatEs(n)}`,
    answer,
    formattedAnswer: formatEs(answer),
    exactNote: isExact
      ? `Cubo perfecto exacto: ${roundedInt}³ = ${formatEs(n)}.`
      : `Cubo no exacto · Newton (1 paso): ${formatEs(newtonRefined)} · Valor real: ${formatEs(exactResult)}.`,
    steps,
    visual,
    visualSummary: {
      tensDigit,
      mappedLastDigit,
      estimate,
      isExact,
      newtonRefined,
      exactResult,
    },
  };
}

function generateCubeRoot(difficulty: Difficulty) {
  const ranges: Record<Difficulty, [number, number]> = {
    1: [2, 12],
    2: [11, 29],
    3: [25, 59],
    4: [45, 85],
    5: [60, 99],
  };
  const [min, max] = ranges[difficulty];
  const useNonExact = difficulty >= 4 && Math.random() > 0.65;
  if (useNonExact) {
    const base = randInt(min, max);
    const offset = randInt(5, 180) * (Math.random() > 0.5 ? 1 : -1);
    const a = Math.max(10, Math.min(999999, base ** 3 + offset));
    return {
      inputs: { a, b: 0 },
      prompt: `∛${a}`,
      answer: Number(Math.cbrt(a).toFixed(2)),
    };
  }
  const root = randInt(min, max);
  const a = root ** 3;
  return { inputs: { a, b: 0 }, prompt: `∛${a}`, answer: root };
}

export const ADVANCED_METHODS: MathMethodDefinition[] = [
  {
    id: 'adv-squares-roots',
    pillar: 'powers',
    name: 'Cuadrados Mentales y Raíz Geométrica',
    shortName: 'n² y √n',
    tagline: 'Domina cuadrados al instante y visualiza cualquier raíz con precisión decimal.',
    difficulty: 3,
    everydayScore: 3,
    visualizer: 'square-root-geo',
    inputSpecs: [
      {
        key: 'a',
        label: 'Número',
        min: 1,
        max: 10000,
        defaultValue: 47,
        hint: 'En modo √a prueba 144, 156, 200 o 500',
      },
      {
        key: 'b',
        label: 'Modo',
        min: 0,
        max: 1,
        step: 1,
        defaultValue: 0,
        hint: '0 para elevar al cuadrado, 1 para raíz cuadrada',
        options: [
          { value: 0, label: 'Cuadrado (n²)' },
          { value: 1, label: 'Raíz (√n)' },
        ],
      },
    ],
    presets: [
      { label: '47²', inputs: { a: 47, b: 0 } },
      { label: '65² (acaba en 5)', inputs: { a: 65, b: 0 } },
      { label: '103²', inputs: { a: 103, b: 0 } },
      { label: '√156 (aprox.)', inputs: { a: 156, b: 1 } },
      { label: '√225 (exacta)', inputs: { a: 225, b: 1 } },
    ],
    whenToUse: [
      'Elevar al cuadrado números terminados en 5 (n×(n+1) seguido de 25).',
      'Cuadrados cercanos a una decena o centena (47², 52², 98², 104²).',
      'Estimar rápidamente áreas, distancias diagonales (Pitágoras) y raíces sin calculadora.',
    ],
    mentalTrigger: 'Para a²: (b ± d)² = b² ± 2bd + d². Para √a: base + resto / (2·base).',
    schoolComparison: {
      schoolTitle: 'Multiplicación completa o algoritmo largo de raíz',
      schoolSteps: [
        'Multiplica 47 × 47 en columnas con llevadas.',
        'O aplica el algoritmo mecánico de raíz cuadrada que casi todos olvidan.',
      ],
      schoolCognitiveLoad: 'Muy alta y sin intuición geométrica de lo que está ocurriendo.',
      numeraAdvantage: '47² = 50² − 2·50·3 + 3² = 2500 − 300 + 9 = 2209.',
      mentalStepsSaved: 'Convierte potencias y raíces en figuras claras.',
    },
    solve: solveSquaresAndRoots,
    generateProblem: generateSquaresAndRoots,
  },
  {
    id: 'adv-cube-root',
    pillar: 'powers',
    name: 'Raíz Cúbica Mental Instantánea',
    shortName: 'Raíz cúbica ∛',
    tagline: 'Adivina la raíz cúbica exacta de un número de 6 cifras en dos segundos.',
    difficulty: 3,
    everydayScore: 2,
    visualizer: 'cube-root-geo',
    inputSpecs: [
      {
        key: 'a',
        label: 'Número',
        min: 1,
        max: 999999,
        defaultValue: 175616,
        hint: 'Prueba cubos perfectos: 175616 (56³), 389017 (73³) o 200000 (aprox.)',
      },
    ],
    presets: [
      { label: '∛175616 (56)', inputs: { a: 175616, b: 0 } },
      { label: '∛389017 (73)', inputs: { a: 389017, b: 0 } },
      { label: '∛19683 (27)', inputs: { a: 19683, b: 0 } },
      { label: '∛200000 (aprox.)', inputs: { a: 200000, b: 0 } },
    ],
    whenToUse: [
      'Para calcular al instante el lado de un cubo con volumen conocido.',
      'Un clásico asombroso del cálculo mental: memoriza los cubos del 1 al 9 y la regla 2↔8, 3↔7.',
      'Para cubos no exactos, un solo paso de Newton-Raphson da gran precisión decimal.',
    ],
    mentalTrigger: 'Corta las 3 últimas cifras: izquierda → decena; última cifra → regla 2↔8, 3↔7.',
    schoolComparison: {
      schoolTitle: 'Descomposición en factores primos',
      schoolSteps: [
        'Divide 175616 entre 2 repetidas veces.',
        'Cuenta exponentes y agrupa de tres en tres.',
        'O recurre directamente a una calculadora.',
      ],
      schoolCognitiveLoad: 'Imposible de hacer mentalmente sin el mapa de últimas cifras.',
      numeraAdvantage: '175 está entre 5³ (125) y 6³ (216) → decena 5. Acaba en 6 → unidad 6. Respuesta: 56.',
      mentalStepsSaved: 'De minutos factorizando a 2 segundos visuales.',
    },
    solve: solveCubeRoot,
    generateProblem: generateCubeRoot,
  },
];
