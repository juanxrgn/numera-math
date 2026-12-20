import type {
  CompoundBarData,
  Difficulty,
  MathMethodDefinition,
  MethodInputs,
  MethodTrace,
  PercentageChunk,
  PercentageGridData,
  TraceStep,
} from '../types/math';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function roundExact(n: number): number {
  return Number(n.toFixed(4));
}

function formatEs(n: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4 }).format(n);
}

function friendlinessScore(p: number): number {
  const abs = Math.abs(p);
  if (abs === 0 || abs === 100 || abs === 50 || abs === 25 || abs === 10 || abs === 20 || abs === 75) {
    return 100;
  }
  if (abs % 100 === 0 && abs <= 1000) return 96;
  if (abs % 50 === 0 && abs <= 500) return 94;
  if (abs % 25 === 0 && abs <= 500) return 90;
  if (abs % 10 === 0 && abs <= 200) return 85;
  if (abs === 1 || abs === 2 || abs === 4 || abs === 5) return 82;
  if (abs % 5 === 0 && abs <= 150) return 70;
  if (abs % 20 === 0) return 80;
  return 20;
}

function decomposePercent(pct: number): number[] {
  const chunks: number[] = [];
  let rem = roundExact(Math.abs(pct));

  // If percentage is very large (>= 200), extract a single clean multiple of 100
  if (rem >= 200) {
    const hundreds = Math.floor(rem / 100) * 100;
    chunks.push(hundreds);
    rem = roundExact(rem - hundreds);
  }

  const bases = [100, 50, 25, 10, 5, 1];
  for (const b of bases) {
    while (rem >= b - 1e-9) {
      chunks.push(b);
      rem = roundExact(rem - b);
    }
  }

  if (rem > 1e-6) {
    chunks.push(rem);
  }

  return chunks.length > 0 ? chunks : [0];
}

function solvePctFlipChunks(inputs: MethodInputs): MethodTrace {
  const percent = roundExact(inputs.a);
  const base = roundExact(inputs.b);
  const result = roundExact((percent * base) / 100);

  const scorePct = friendlinessScore(percent);
  const scoreBase = friendlinessScore(base);
  const usedFlip = scoreBase > scorePct && Math.abs(base) > 0;

  const displayPercent = usedFlip ? base : percent;
  const displayBase = usedFlip ? percent : base;

  const rawPercents = decomposePercent(displayPercent);
  const chunks: PercentageChunk[] = rawPercents.map((p, idx) => ({
    label: `${formatEs(p)}%`,
    percent: p,
    value: roundExact((p * displayBase) / 100),
    stepIndex: idx + 1,
  }));

  const sign = (percent < 0 ? -1 : 1) * (base < 0 ? -1 : 1);
  if (sign < 0) {
    chunks.forEach((c) => {
      c.value = roundExact(-Math.abs(c.value));
    });
  }

  const steps: TraceStep[] = [
    {
      index: 0,
      title: usedFlip ? '¡Invierte el porcentaje! (x% de y = y% de x)' : 'Descompón en bloques fáciles',
      narration: usedFlip
        ? `Por la propiedad conmutativa de la multiplicación, ${formatEs(percent)}% de ${formatEs(base)} es EXACTAMENTE igual a ${formatEs(base)}% de ${formatEs(percent)}. ¡Y calcular el ${formatEs(base)}% es muchísimo más fácil!`
        : `Construimos el ${formatEs(displayPercent)}% de ${formatEs(displayBase)} sumando bloques clave (50%, 25%, 10%, 5% y 1%).`,
      expression: usedFlip
        ? `${formatEs(percent)}% de ${formatEs(base)} = ${formatEs(base)}% de ${formatEs(percent)}`
        : `${formatEs(displayPercent)}% = ${chunks.map((c) => c.label).join(' + ')}`,
      runningValue: 0,
      highlightKey: 'intro',
      visualData: { usedFlip, displayPercent, displayBase },
    },
  ];

  let running = 0;
  chunks.forEach((chunk, idx) => {
    running = roundExact(running + chunk.value);
    const tip =
      chunk.percent === 50
        ? 'la mitad'
        : chunk.percent === 25
        ? 'un cuarto'
        : chunk.percent === 10
        ? 'correr la coma 1 lugar'
        : chunk.percent === 5
        ? 'la mitad del 10%'
        : chunk.percent === 1
        ? 'correr la coma 2 lugares'
        : chunk.percent === 100
        ? 'el total completo'
        : `${chunk.percent / 100} veces`;

    steps.push({
      index: chunk.stepIndex,
      title: `Calcula ${chunk.label} de ${formatEs(displayBase)}`,
      narration: `El ${chunk.label} es ${tip}: ${formatEs(chunk.value)}. Acumulamos ${formatEs(running)}.`,
      expression: `${chunk.label} de ${formatEs(displayBase)} = ${formatEs(chunk.value)}`,
      runningValue: running,
      highlightKey: `chunk-${idx}`,
      visualData: { chunkIndex: idx, percent: chunk.percent, value: chunk.value },
    });
  });

  steps.push({
    index: chunks.length + 1,
    title: 'Suma todos los bloques',
    narration: `${chunks.map((c) => formatEs(c.value)).join(' + ')} = ${formatEs(result)}. ¡Exacto al decimal!`,
    expression: `${formatEs(percent)}% de ${formatEs(base)} = ${formatEs(result)}`,
    runningValue: result,
    highlightKey: 'done',
    visualData: { result },
  });

  const visual: PercentageGridData = {
    kind: 'percentage-grid',
    percent,
    base,
    usedFlip,
    displayPercent,
    displayBase,
    chunks,
    result,
  };

  return {
    methodId: 'pct-flip-chunks',
    visualizer: 'percentage-grid',
    inputs: { a: percent, b: base },
    problemText: `${formatEs(percent)}% de ${formatEs(base)}`,
    answer: result,
    formattedAnswer: formatEs(result),
    exactNote: usedFlip
      ? `Reversibilidad aplicada: ${formatEs(percent)}% de ${formatEs(base)} = ${formatEs(base)}% de ${formatEs(percent)}.`
      : undefined,
    steps,
    visual,
    visualSummary: {
      usedFlip,
      chunkCount: chunks.length,
      result,
    },
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function fmtSignedPct(n: number): string {
  if (n > 0) return `+${formatEs(n)}%`;
  if (n < 0) return `−${formatEs(Math.abs(n))}%`;
  return '0%';
}

function solveCompoundChange(inputs: MethodInputs): MethodTrace {
  const baseValue = round2(Math.max(1, inputs.a));
  const change1Pct = round2(inputs.b);
  const change2Pct = round2(inputs.c ?? 0);

  const afterFirstExact = baseValue * (1 + change1Pct / 100);
  const finalExact = afterFirstExact * (1 + change2Pct / 100);
  const afterFirst = round2(afterFirstExact);
  const finalValue = round2(finalExact);
  const netChangePct = round2(((finalExact - baseValue) / baseValue) * 100);
  const naiveSumPct = round2(change1Pct + change2Pct);
  const inverseRecoveryPct =
    finalExact !== 0 ? round2(((baseValue - finalExact) / finalExact) * 100) : 0;

  const overlapPct = round2((change1Pct * change2Pct) / 100);

  const steps: TraceStep[] = [
    {
      index: 0,
      title: `Aplica el primer cambio (${fmtSignedPct(change1Pct)})`,
      narration: `Partimos de ${formatEs(baseValue)} y aplicamos ${fmtSignedPct(change1Pct)}. Multiplicamos por ${formatEs(roundExact(1 + change1Pct / 100))} y aterrizamos en ${formatEs(afterFirst)}.`,
      expression: `${formatEs(baseValue)} × ${formatEs(roundExact(1 + change1Pct / 100))} = ${formatEs(afterFirst)}`,
      runningValue: afterFirst,
      highlightKey: 'stage-1',
      visualData: { baseValue, change1Pct, afterFirst },
    },
    {
      index: 1,
      title: `Aplica el segundo cambio sobre el nuevo valor (${fmtSignedPct(change2Pct)})`,
      narration: `El error más común es sumar ${fmtSignedPct(change1Pct)} y ${fmtSignedPct(change2Pct)} como si dieran ${fmtSignedPct(naiveSumPct)}. En realidad, el segundo cambio actúa sobre ${formatEs(afterFirst)} y nos deja en ${formatEs(finalValue)}.`,
      expression: `${formatEs(afterFirst)} × ${formatEs(roundExact(1 + change2Pct / 100))} = ${formatEs(finalValue)}`,
      runningValue: finalValue,
      highlightKey: 'stage-2',
      visualData: { afterFirst, change2Pct, finalValue },
    },
    {
      index: 2,
      title: `Variación neta real: ${fmtSignedPct(netChangePct)}`,
      narration: `Con la fórmula de atajo mental: a + b + (a·b)/100 = ${formatEs(change1Pct)} + (${formatEs(change2Pct)}) + (${formatEs(overlapPct)}) = ${fmtSignedPct(netChangePct)} (frente al engañoso ${fmtSignedPct(naiveSumPct)}).`,
      expression: `Cambio neto = ${fmtSignedPct(netChangePct)}  (suma ingenua: ${fmtSignedPct(naiveSumPct)})`,
      runningValue: fmtSignedPct(netChangePct),
      highlightKey: 'net',
      visualData: { netChangePct, naiveSumPct, overlapPct },
    },
    {
      index: 3,
      title: '¿Cómo recuperar el valor inicial?',
      narration:
        finalValue === baseValue
          ? `Ya estás en el valor inicial (${formatEs(baseValue)}), así que no necesitas recuperación (0%).`
          : `Para volver desde ${formatEs(finalValue)} exactamente hasta ${formatEs(baseValue)} necesitas aplicar un cambio inverso de ${fmtSignedPct(inverseRecoveryPct)}.`,
      expression: `Recuperación inversa: (${formatEs(baseValue)} − ${formatEs(finalValue)}) ÷ ${formatEs(finalValue)} = ${fmtSignedPct(inverseRecoveryPct)}`,
      runningValue: finalValue,
      highlightKey: 'done',
      visualData: { inverseRecoveryPct, finalValue },
    },
  ];

  const visual: CompoundBarData = {
    kind: 'compound-bar',
    baseValue,
    change1Pct,
    change2Pct,
    afterFirst,
    finalValue,
    netChangePct,
    naiveSumPct,
    inverseRecoveryPct,
  };

  return {
    methodId: 'pct-compound-change',
    visualizer: 'compound-bar',
    inputs: { a: baseValue, b: change1Pct, c: change2Pct },
    problemText: `${formatEs(baseValue)} → ${fmtSignedPct(change1Pct)}, luego ${fmtSignedPct(change2Pct)}`,
    answer: finalValue,
    formattedAnswer: formatEs(finalValue),
    exactNote: `Variación neta real: ${fmtSignedPct(netChangePct)} (suma ingenua: ${fmtSignedPct(naiveSumPct)}). Para volver a ${formatEs(baseValue)}: ${fmtSignedPct(inverseRecoveryPct)}.`,
    steps,
    visual,
    visualSummary: {
      afterFirst,
      finalValue,
      netChangePct,
      naiveSumPct,
      inverseRecoveryPct,
    },
  };
}

function generatePercentage(difficulty: Difficulty) {
  let pct: number;
  let base: number;
  if (difficulty === 1) {
    pct = [10, 20, 25, 50][randInt(0, 3)];
    base = randInt(2, 20) * 10;
  } else if (difficulty === 2) {
    // Flip-friendly examples!
    if (Math.random() > 0.4) {
      base = [25, 50, 100, 200][randInt(0, 3)];
      pct = randInt(6, 48);
    } else {
      pct = [15, 25, 30, 75][randInt(0, 3)];
      base = randInt(4, 30) * 4;
    }
  } else if (difficulty === 3) {
    pct = [12, 15, 18, 21, 35, 40][randInt(0, 5)];
    base = randInt(4, 25) * 20;
  } else if (difficulty === 4) {
    pct = randInt(6, 68);
    base = randInt(1, 9) * 50 + (Math.random() > 0.5 ? 0 : 25);
  } else {
    pct = randInt(7, 145);
    base = randInt(45, 960);
  }
  const ans = roundExact((pct * base) / 100);
  return { inputs: { a: pct, b: base }, prompt: `${pct}% de ${base}`, answer: ans };
}

function generateCompoundChange(difficulty: Difficulty) {
  let base: number;
  let c1: number;
  let c2: number;
  if (difficulty === 1) {
    base = [100, 200, 50][randInt(0, 2)];
    c1 = [10, 20, -20, -10][randInt(0, 3)];
    c2 = [10, -10, 20, -20][randInt(0, 3)];
  } else if (difficulty === 2) {
    base = [100, 200, 400, 500][randInt(0, 3)];
    c1 = [20, 25, -20, -25, 30][randInt(0, 4)];
    c2 = [-20, -10, 20, -25, 10][randInt(0, 4)];
  } else if (difficulty === 3) {
    base = randInt(2, 10) * 100;
    c1 = [-30, -20, -15, 15, 20, 25, 40, 50][randInt(0, 7)];
    c2 = [-30, -20, -10, 10, 20, 25][randInt(0, 5)];
  } else if (difficulty === 4) {
    base = randInt(1, 20) * 50;
    c1 = randInt(-40, 60);
    if (c1 === 0) c1 = 25;
    c2 = randInt(-35, 50);
    if (c2 === 0) c2 = -20;
  } else {
    base = randInt(120, 2500);
    c1 = randInt(-50, 80);
    if (c1 === 0) c1 = 35;
    c2 = randInt(-45, 70);
    if (c2 === 0) c2 = -30;
  }

  const finalValue = round2(base * (1 + c1 / 100) * (1 + c2 / 100));
  return {
    inputs: { a: base, b: c1, c: c2 },
    prompt: `${base} (${fmtSignedPct(c1)} y luego ${fmtSignedPct(c2)})`,
    answer: finalValue,
  };
}

export const PERCENTAGE_METHODS: MathMethodDefinition[] = [
  {
    id: 'pct-flip-chunks',
    pillar: 'percentages',
    name: 'Reversibilidad y Bloques de Porcentaje',
    shortName: 'Reversible / Bloques',
    tagline: '¡18% de 50 es igual a 50% de 18! Y cualquier otro se arma con piezas clave.',
    difficulty: 1,
    everydayScore: 5,
    visualizer: 'percentage-grid',
    inputSpecs: [
      { key: 'a', label: 'Porcentaje (%)', min: 1, max: 200, defaultValue: 18 },
      { key: 'b', label: 'Cantidad base', min: 1, max: 10000, defaultValue: 50 },
    ],
    presets: [
      { label: '18% de 50 (invierte)', inputs: { a: 18, b: 50 } },
      { label: '16% de 25 (invierte)', inputs: { a: 16, b: 25 } },
      { label: '35% de 240 (bloques)', inputs: { a: 35, b: 240 } },
      { label: '21% de 300 (IVA)', inputs: { a: 21, b: 300 } },
    ],
    whenToUse: [
      'Descuentos en tiendas, propinas, impuestos (IVA) y comisiones.',
      'Siempre que la base sea 50, 25, 20, 10 o un múltiplo de 100: dale la vuelta.',
      'Cuando necesitas exactitud mental usando solo 50%, 25%, 10%, 5% y 1%.',
    ],
    mentalTrigger: '¿Se ve difícil? ¡Gíralo! Si sigue igual, trocéalo en 10%, 5% y 1%.',
    schoolComparison: {
      schoolTitle: 'Multiplicar por decimal y dividir entre 100',
      schoolSteps: [
        'Escribe 50 × 18.',
        'Multiplica 50 × 8 = 400 y 50 × 10 = 500.',
        'Suma 900 y divide entre 100 → 9.',
      ],
      schoolCognitiveLoad: 'Ineficiente: ignora la simetría entre porcentaje y base.',
      numeraAdvantage: 'Gira el problema: 50% de 18 = la mitad de 18 = 9.',
      mentalStepsSaved: 'Casi instantáneo en descuentos y propinas.',
    },
    solve: solvePctFlipChunks,
    generateProblem: generatePercentage,
  },
  {
    id: 'pct-compound-change',
    pillar: 'percentages',
    name: 'Variación Compuesta y Porcentaje Inverso',
    shortName: 'Compuesto / Inv.',
    tagline: '¡Subir 20% y bajar 20% NO te deja igual! Descubre el cambio real y cómo recuperarte.',
    difficulty: 2,
    everydayScore: 5,
    visualizer: 'compound-bar',
    inputSpecs: [
      { key: 'a', label: 'Valor base', min: 10, max: 10000, defaultValue: 100 },
      { key: 'b', label: 'Cambio 1 (%)', min: -80, max: 150, defaultValue: 20 },
      { key: 'c', label: 'Cambio 2 (%)', min: -80, max: 150, defaultValue: -20 },
    ],
    presets: [
      { label: '100: +20%, −20%', inputs: { a: 100, b: 20, c: -20 } },
      { label: '200: −20%, −10%', inputs: { a: 200, b: -20, c: -10 } },
      { label: '100: −50%, +50%', inputs: { a: 100, b: -50, c: 50 } },
      { label: '500: +10%, +10%', inputs: { a: 500, b: 10, c: 10 } },
    ],
    whenToUse: [
      'Rebajas encadenadas en tiendas (ej. −20% más −10% adicional en caja).',
      'Subidas y bajadas en bolsa, ahorro o inflación acumulada.',
      'Cuando quieres saber qué subida exacta necesitas para recuperar una pérdida.',
    ],
    mentalTrigger: 'Multiplica los factores (1 + a)(1 + b) o usa a + b + (a·b)/100.',
    schoolComparison: {
      schoolTitle: 'Trampa intuitiva de sumar porcentajes',
      schoolSteps: [
        'Creer que +20% y −20% se cancelan y dan 0%.',
        'O que un descuento de 20% + 10% equivale a 30%.',
      ],
      schoolCognitiveLoad: 'Cae en la falacia aditiva porque olvida que el segundo % cambia de base.',
      numeraAdvantage: 'Muestra las tres barras reales (Base → Tras 1º → Final) y la recuperación inversa exacta.',
      mentalStepsSaved: 'Vacuna mental definitiva contra engaños de precios y finanzas.',
    },
    solve: solveCompoundChange,
    generateProblem: generateCompoundChange,
  },
];
