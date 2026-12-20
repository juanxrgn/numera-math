import type {
  BalanceStage,
  Difficulty,
  EquationBalanceData,
  GaussStaircaseData,
  MathMethodDefinition,
  MethodInputs,
  MethodTrace,
  TraceStep,
} from '../types/math';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatEs(n: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4 }).format(n);
}

function formatSide(xCoeff: number, constant: number): string {
  const parts: string[] = [];
  if (xCoeff !== 0) {
    if (xCoeff === 1) parts.push('x');
    else if (xCoeff === -1) parts.push('−x');
    else parts.push(`${formatEs(xCoeff)}x`);
  }
  if (constant !== 0 || parts.length === 0) {
    if (parts.length === 0) {
      parts.push(constant < 0 ? `−${formatEs(Math.abs(constant))}` : formatEs(constant));
    } else if (constant > 0) {
      parts.push(`+ ${formatEs(constant)}`);
    } else {
      parts.push(`− ${formatEs(Math.abs(constant))}`);
    }
  }
  return parts.join(' ');
}

function solveBalanceEquations(inputs: MethodInputs): MethodTrace {
  const a = Math.round(inputs.a);
  const b = Math.round(inputs.b);
  const c = Math.round(inputs.c ?? 0);
  const d = Math.round(inputs.d ?? 0);
  const problemText = `${formatSide(a, b)} = ${formatSide(c, d)}`;

  // Safe handling when coefficients of x are equal (a === c)
  if (a === c) {
    const isIdentity = b === d;
    const stages: BalanceStage[] = [
      {
        label: 'Balanza inicial',
        leftX: a,
        leftConst: b,
        rightX: c,
        rightConst: d,
        actionText: `Ecuación de partida: ${problemText}.`,
        stepIndex: 0,
      },
      {
        label: `Quitar ${a}x de ambos lados`,
        leftX: 0,
        leftConst: b,
        rightX: 0,
        rightConst: d,
        actionText: isIdentity
          ? `Al retirar ${a}x de cada platillo queda ${b} = ${d}, siempre verdadero.`
          : `Al retirar ${a}x de cada platillo queda ${b} = ${d}, lo cual es imposible.`,
        stepIndex: 1,
      },
    ];

    const solutionText = isIdentity ? 'Infinitas soluciones (ℝ)' : 'Sin solución';
    const steps: TraceStep[] = stages.map((st, idx) => ({
      index: idx,
      title: st.label,
      narration: st.actionText,
      expression: `${formatSide(st.leftX, st.leftConst)} = ${formatSide(st.rightX, st.rightConst)}`,
      runningValue: idx === 1 ? solutionText : problemText,
      highlightKey: `stage-${idx}`,
      visualData: { ...st },
    }));

    const visual: EquationBalanceData = {
      kind: 'equation-balance',
      a,
      b,
      c,
      d,
      stages,
      solutionX: 0,
      solutionText,
    };

    return {
      methodId: 'alg-balance-equations',
      visualizer: 'equation-balance',
      inputs: { a, b, c, d },
      problemText,
      answer: 0,
      formattedAnswer: solutionText,
      exactNote: isIdentity
        ? 'Los coeficientes de x coinciden y las constantes son iguales: todo número real es solución.'
        : 'Los coeficientes de x coinciden pero las constantes difieren: no existe ninguna solución real.',
      steps,
      visual,
      visualSummary: { degenerate: true, isIdentity, solutionText },
    };
  }

  // Standard unique solution: ax + b = cx + d
  const exactSol = (d - b) / (a - c);
  const solutionX = Number(exactSol.toFixed(2));
  const isIntSol = Math.abs(exactSol - Math.round(exactSol)) < 1e-9;
  const solutionDisplay = isIntSol ? Math.round(exactSol) : solutionX;
  const solutionText = isIntSol
    ? `x = ${solutionDisplay}`
    : `x ≈ ${formatEs(solutionX)}`;

  const xOnLeft = a > c;
  const stages: BalanceStage[] = [];

  stages.push({
    label: 'Balanza inicial equilibrada',
    leftX: a,
    leftConst: b,
    rightX: c,
    rightConst: d,
    actionText: `Cada platillo pesa exactamente lo mismo: ${problemText}. Todo lo que hagamos a un lado debemos repetirlo en el otro.`,
    stepIndex: 0,
  });

  // Step 1: Remove smaller x term from both sides
  const removeX = xOnLeft ? c : a;
  const s1LeftX = a - removeX;
  const s1RightX = c - removeX;
  if (removeX !== 0) {
    const actionLabel =
      removeX > 0 ? `Quita ${removeX}x de ambos platillos` : `Suma ${Math.abs(removeX)}x a ambos platillos`;
    stages.push({
      label: actionLabel,
      leftX: s1LeftX,
      leftConst: b,
      rightX: s1RightX,
      rightConst: d,
      actionText: `Así dejamos las incógnitas x reunidas en un solo lado sin romper el equilibrio.`,
      stepIndex: stages.length,
    });
  }

  // Step 2: Remove constant from the side containing x
  const constToRemove = xOnLeft ? b : d;
  const s2LeftConst = b - constToRemove;
  const s2RightConst = d - constToRemove;
  if (constToRemove !== 0) {
    const actionLabel =
      constToRemove > 0
        ? `Resta ${constToRemove} en ambos lados`
        : `Suma ${Math.abs(constToRemove)} en ambos lados`;
    stages.push({
      label: actionLabel,
      leftX: s1LeftX,
      leftConst: s2LeftConst,
      rightX: s1RightX,
      rightConst: s2RightConst,
      actionText: `Ahora los bloques x quedan completamente solos en un platillo y los números sueltos en el otro.`,
      stepIndex: stages.length,
    });
  }

  // Step 3: Divide both sides by the positive remaining coefficient of x
  const finalCoeff = xOnLeft ? s1LeftX : s1RightX;
  stages.push({
    label: `Divide ambos lados entre ${finalCoeff}`,
    leftX: xOnLeft ? 1 : 0,
    leftConst: xOnLeft ? 0 : solutionDisplay,
    rightX: xOnLeft ? 0 : 1,
    rightConst: xOnLeft ? solutionDisplay : 0,
    actionText: `Repartimos el peso numérico entre las ${finalCoeff} caja(s) x: cada x vale exactamente ${formatEs(solutionDisplay)}.`,
    stepIndex: stages.length,
  });

  const steps: TraceStep[] = stages.map((st, idx) => ({
    index: idx,
    title: st.label,
    narration: st.actionText,
    expression: `${formatSide(st.leftX, st.leftConst)} = ${formatSide(st.rightX, st.rightConst)}`,
    runningValue: idx === stages.length - 1 ? solutionText : `${formatSide(st.leftX, st.leftConst)} = ${formatSide(st.rightX, st.rightConst)}`,
    highlightKey: idx === stages.length - 1 ? 'done' : `stage-${idx}`,
    visualData: { ...st },
  }));

  const visual: EquationBalanceData = {
    kind: 'equation-balance',
    a,
    b,
    c,
    d,
    stages,
    solutionX: solutionDisplay,
    solutionText,
  };

  return {
    methodId: 'alg-balance-equations',
    visualizer: 'equation-balance',
    inputs: { a, b, c, d },
    problemText,
    answer: solutionDisplay,
    formattedAnswer: formatEs(solutionDisplay),
    exactNote: isIntSol
      ? `Comprobación: lado izq = ${a * solutionDisplay + b}, lado der = ${c * solutionDisplay + d}. ¡Equilibrio exacto!`
      : `Solución fraccionaria exacta: ${d - b}/${a - c} ≈ ${formatEs(solutionX)}.`,
    steps,
    visual,
    visualSummary: {
      stages: stages.length,
      solutionX: solutionDisplay,
      solutionText,
    },
  };
}

function solveGaussSeries(inputs: MethodInputs): MethodTrace {
  const firstTerm = Math.round(inputs.a);
  const step = Math.round(inputs.b);
  const numTerms = Math.max(2, Math.round(inputs.c ?? 100));

  const lastTerm = firstTerm + (numTerms - 1) * step;
  const pairSum = firstTerm + lastTerm;
  const total = (numTerms * pairSum) / 2;

  // Build visual terms array: all if <= 16, else first 8 + last 4
  const terms: number[] = [];
  if (numTerms <= 16) {
    for (let i = 0; i < numTerms; i++) {
      terms.push(firstTerm + i * step);
    }
  } else {
    for (let i = 0; i < 8; i++) {
      terms.push(firstTerm + i * step);
    }
    for (let i = numTerms - 4; i < numTerms; i++) {
      terms.push(firstTerm + i * step);
    }
  }

  const pairCountText =
    numTerms % 2 === 0
      ? `${numTerms / 2} parejas exactas`
      : `${numTerms}/2 = ${formatEs(numTerms / 2)} parejas`;

  const secondTerm = firstTerm + step;
  const penultimateTerm = lastTerm - step;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Halla el último término de la progresión',
      narration: `Empezamos en ${firstTerm}, avanzamos de ${step} en ${step} y queremos sumar ${numTerms} términos. El último término es ${firstTerm} + (${numTerms} − 1) × ${step} = ${lastTerm}.`,
      expression: `aₙ = ${firstTerm} + ${numTerms - 1}·${step} = ${lastTerm}`,
      runningValue: `Último = ${lastTerm}`,
      highlightKey: 'last-term',
      visualData: { firstTerm, step, numTerms, lastTerm },
    },
    {
      index: 1,
      title: 'Empareja extremos como el niño Gauss',
      narration: `Si doblas la escalera sobre sí misma, todas las parejas suman lo mismo: (${firstTerm} + ${lastTerm}) = ${pairSum}, (${secondTerm} + ${penultimateTerm}) = ${pairSum}, ¡y así sucesivamente!`,
      expression: `${firstTerm} + ${lastTerm} = ${pairSum}`,
      runningValue: `Pareja = ${pairSum}`,
      highlightKey: 'pair-sum',
      visualData: { pairSum },
    },
    {
      index: 2,
      title: `Multiplica por ${pairCountText}`,
      narration: `Con ${numTerms} términos formamos ${pairCountText} de valor ${pairSum}. Multiplicamos: (${numTerms} × ${pairSum}) ÷ 2 = ${formatEs(total)}.`,
      expression: `S = (${numTerms} × ${pairSum}) ÷ 2 = ${formatEs(total)}`,
      runningValue: total,
      highlightKey: 'done',
      visualData: { total, numTerms, pairSum },
    },
  ];

  const visual: GaussStaircaseData = {
    kind: 'gauss-staircase',
    firstTerm,
    step,
    numTerms,
    lastTerm,
    pairSum,
    terms,
    total,
  };

  return {
    methodId: 'alg-gauss-series',
    visualizer: 'gauss-staircase',
    inputs: { a: firstTerm, b: step, c: numTerms },
    problemText: `${firstTerm} + ${secondTerm} + … + ${lastTerm} (${numTerms} términos)`,
    answer: total,
    formattedAnswer: formatEs(total),
    exactNote: `Fórmula de Gauss: n·(a₁ + aₙ)/2 = ${numTerms}·(${firstTerm} + ${lastTerm})/2 = ${formatEs(total)}.`,
    steps,
    visual,
    visualSummary: {
      firstTerm,
      lastTerm,
      pairSum,
      numTerms,
      total,
    },
  };
}

function generateBalanceEquations(difficulty: Difficulty) {
  const coeffRanges: Record<Difficulty, [number, number]> = {
    1: [2, 5],
    2: [3, 7],
    3: [4, 10],
    4: [5, 14],
    5: [6, 18],
  };
  const xRanges: Record<Difficulty, [number, number]> = {
    1: [1, 6],
    2: [2, 9],
    3: [-8, 12],
    4: [-12, 16],
    5: [-20, 20],
  };
  const [, cMax] = coeffRanges[difficulty];
  const [xMin, xMax] = xRanges[difficulty];

  let x = randInt(xMin, xMax);
  if (x === 0) x = 3;

  const diff = randInt(1, Math.max(2, Math.floor(cMax * 0.6)));
  let c = randInt(0, Math.min(8, cMax - diff));
  let a = c + diff;
  if (Math.random() > 0.5 && difficulty >= 3) {
    [a, c] = [c, a];
  }
  const b = randInt(difficulty >= 3 ? -20 : 1, 20);
  const d = (a - c) * x + b;

  return {
    inputs: { a, b, c, d },
    prompt: `${formatSide(a, b)} = ${formatSide(c, d)}`,
    answer: x,
  };
}

function generateGaussSeries(difficulty: Difficulty) {
  if (difficulty === 1) {
    const c = [10, 12, 14, 20][randInt(0, 3)];
    const a = 1;
    const b = 1;
    const total = (c * (2 * a + (c - 1) * b)) / 2;
    return {
      inputs: { a, b, c },
      prompt: `Suma del 1 al ${c}`,
      answer: total,
    };
  }
  if (difficulty === 2) {
    const c = [20, 30, 40, 50, 100][randInt(0, 4)];
    const a = 1;
    const b = 1;
    const total = (c * (2 * a + (c - 1) * b)) / 2;
    return {
      inputs: { a, b, c },
      prompt: `Suma del 1 al ${c}`,
      answer: total,
    };
  }
  const a = difficulty === 3 ? randInt(1, 10) : randInt(2, 25);
  const b = difficulty === 3 ? randInt(1, 4) : randInt(2, 8);
  const c = difficulty === 3 ? randInt(8, 20) : difficulty === 4 ? randInt(12, 40) : randInt(20, 80);
  const last = a + (c - 1) * b;
  const total = (c * (a + last)) / 2;
  return {
    inputs: { a, b, c },
    prompt: `${a} + ${a + b} + … + ${last} (${c} tér.)`,
    answer: total,
  };
}

export const ALGEBRA_METHODS: MathMethodDefinition[] = [
  {
    id: 'alg-balance-equations',
    pillar: 'algebra',
    name: 'Balanza Visual de Ecuaciones',
    shortName: 'Balanza x',
    tagline: 'Resuelve ax + b = cx + d sin memorizar "pasa restando o dividiendo".',
    difficulty: 2,
    everydayScore: 4,
    visualizer: 'equation-balance',
    inputSpecs: [
      { key: 'a', label: 'Coeficiente x (izq.)', min: -20, max: 20, defaultValue: 5 },
      { key: 'b', label: 'Constante (izq.)', min: -100, max: 100, defaultValue: 3 },
      { key: 'c', label: 'Coeficiente x (der.)', min: -20, max: 20, defaultValue: 2 },
      { key: 'd', label: 'Constante (der.)', min: -100, max: 100, defaultValue: 15 },
    ],
    presets: [
      { label: '5x + 3 = 2x + 15', inputs: { a: 5, b: 3, c: 2, d: 15 } },
      { label: '7x − 4 = 3x + 16', inputs: { a: 7, b: -4, c: 3, d: 16 } },
      { label: '2x + 18 = 5x + 3', inputs: { a: 2, b: 18, c: 5, d: 3 } },
      { label: '4x + 5 = 4x + 12 (sin sol.)', inputs: { a: 4, b: 5, c: 4, d: 12 } },
    ],
    whenToUse: [
      'Cualquier ecuación lineal de una incógnita (ax + b = cx + d).',
      'Cuando quieres entender físicamente por qué hacemos la misma operación en ambos lados.',
      'Problemas de presupuestos, comparativas de tarifas o repartos con incógnita.',
    ],
    mentalTrigger: 'Quita las x del lado menor, quita el número suelto y divide entre las x que quedan.',
    schoolComparison: {
      schoolTitle: 'Reglas mecánicas de transposición',
      schoolSteps: [
        '"Lo que suma pasa restando."',
        '"Lo que multiplica pasa dividiendo."',
        'Riesgo frecuente de cambiar mal un signo.',
      ],
      schoolCognitiveLoad: 'Memorización ciega sin comprensión de la igualdad.',
      numeraAdvantage: 'Visualiza una balanza real: si quitas lo mismo en ambos platillos, sigue equilibrada.',
      mentalStepsSaved: 'Cero reglas mágicas; pura lógica visual.',
    },
    solve: solveBalanceEquations,
    generateProblem: generateBalanceEquations,
  },
  {
    id: 'alg-gauss-series',
    pillar: 'algebra',
    name: 'Sumas de Gauss y Progresiones',
    shortName: 'Gauss',
    tagline: 'Suma del 1 al 100 (o cualquier serie aritmética) en dos segundos.',
    difficulty: 2,
    everydayScore: 4,
    visualizer: 'gauss-staircase',
    inputSpecs: [
      { key: 'a', label: 'Primer término (a₁)', min: -100, max: 500, defaultValue: 1 },
      { key: 'b', label: 'Paso (d)', min: 1, max: 50, defaultValue: 1 },
      { key: 'c', label: 'Nº de términos (n)', min: 2, max: 1000, defaultValue: 100 },
    ],
    presets: [
      { label: '1 + 2 + … + 100', inputs: { a: 1, b: 1, c: 100 } },
      { label: '1 + 2 + … + 20', inputs: { a: 1, b: 1, c: 20 } },
      { label: '2 + 4 + … + 40', inputs: { a: 2, b: 2, c: 20 } },
      { label: '5 + 10 + … + 75', inputs: { a: 5, b: 5, c: 15 } },
    ],
    whenToUse: [
      'Sumar secuencias con paso constante (enteros consecutivos, pares, impares, múltiplos).',
      'Retos de ahorro progresivo, entrenamiento diario o conteo de filas triangulares.',
      'Análisis rápido de algoritmos O(n²) y combinatoria básica.',
    ],
    mentalTrigger: 'Suma el primero con el último, multiplica por cuántos hay y divide entre 2.',
    schoolComparison: {
      schoolTitle: 'Sumar término a término',
      schoolSteps: [
        '1 + 2 = 3, +3 = 6, +4 = 10, +5 = 15...',
        '99 sumas consecutivas con altísima probabilidad de error.',
      ],
      schoolCognitiveLoad: 'Agotador e inviable para series de 50 o 100 términos.',
      numeraAdvantage: '(1 + 100) × 50 = 101 × 50 = 5050. ¡Una sola multiplicación!',
      mentalStepsSaved: 'De 99 operaciones a 1 pareja simétrica.',
    },
    solve: solveGaussSeries,
    generateProblem: generateGaussSeries,
  },
];
