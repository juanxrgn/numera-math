import type {
  BayesGridData,
  CombinatoricsPascalData,
  Difficulty,
  ExpectedValueData,
  MathMethodDefinition,
  MethodInputs,
  MethodTrace,
  NormalCurveData,
  TraceStep,
} from '../types/math';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function formatEs(n: number, maxFrac = 2): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: maxFrac }).format(n);
}

/* ============================================================================
 * 1. Teorema de Bayes Visual — Frecuencias Naturales
 * ========================================================================== */
function solveBayesVisual(inputs: MethodInputs): MethodTrace {
  const population = 1000;
  const prevalencePct = clamp(Math.round(inputs.a), 1, 50);
  const sensitivityPct = clamp(Math.round(inputs.b), 50, 99);
  const specificityPct = clamp(Math.round(inputs.c ?? 90), 50, 99);

  const sickCount = Math.round(population * (prevalencePct / 100));
  const healthyCount = population - sickCount;

  const truePositives = Math.round(sickCount * (sensitivityPct / 100));
  const falseNegatives = sickCount - truePositives;

  const trueNegatives = Math.round(healthyCount * (specificityPct / 100));
  const falsePositives = healthyCount - trueNegatives;

  const totalPositives = truePositives + falsePositives;
  const posteriorPct = Number(
    ((truePositives / Math.max(1, totalPositives)) * 100).toFixed(1)
  );

  const steps: TraceStep[] = [
    {
      index: 0,
      title: `Imagina ${population} personas reales`,
      narration: `En vez de fracciones abstractas, tomamos ${population} personas. Con una prevalencia del ${prevalencePct}%, exactamente ${sickCount} personas tienen la condición y ${healthyCount} están sanas.`,
      expression: `1000 × ${prevalencePct}% = ${sickCount} con la condición · ${healthyCount} sin ella`,
      runningValue: sickCount,
      highlightKey: 'prevalence',
      visualData: { population, sickCount, healthyCount },
    },
    {
      index: 1,
      title: `Aplica sensibilidad (${sensitivityPct}%) a quienes la tienen`,
      narration: `De las ${sickCount} personas que sí la tienen, el test acierta en el ${sensitivityPct}%: obtenemos ${truePositives} verdaderos positivos (VP) y ${falseNegatives} falsos negativos (FN).`,
      expression: `VP = ${sickCount} × ${sensitivityPct}% = ${truePositives} (FN = ${falseNegatives})`,
      runningValue: truePositives,
      highlightKey: 'sensitivity',
      visualData: { truePositives, falseNegatives },
    },
    {
      index: 2,
      title: `Aplica especificidad (${specificityPct}%) a quienes no la tienen`,
      narration: `De las ${healthyCount} personas sanas, el test descarta correctamente al ${specificityPct}% (${trueNegatives} verdaderos negativos), pero produce ${falsePositives} falsas alarmas (FP).`,
      expression: `FP = ${healthyCount} − ${trueNegatives} = ${falsePositives}`,
      runningValue: falsePositives,
      highlightKey: 'specificity',
      visualData: { trueNegatives, falsePositives },
    },
    {
      index: 3,
      title: 'Divide los aciertos entre todos los positivos',
      narration: `Entre las ${totalPositives} personas con test positivo (${truePositives} VP + ${falsePositives} FP), solo ${truePositives} la tienen realmente. La probabilidad posterior es ${formatEs(posteriorPct, 1)}%.`,
      expression: `P(real | +) = ${truePositives} / (${truePositives} + ${falsePositives}) = ${formatEs(posteriorPct, 1)}%`,
      runningValue: posteriorPct,
      highlightKey: 'done',
      visualData: { totalPositives, posteriorPct },
    },
  ];

  const visual: BayesGridData = {
    kind: 'bayes-grid',
    population,
    prevalencePct,
    sensitivityPct,
    specificityPct,
    truePositives,
    falsePositives,
    falseNegatives,
    trueNegatives,
    posteriorPct,
  };

  return {
    methodId: 'prob-bayes-visual',
    visualizer: 'bayes-grid',
    inputs: { a: prevalencePct, b: sensitivityPct, c: specificityPct },
    problemText: `Bayes: Prev ${prevalencePct}% · Sens ${sensitivityPct}% · Esp ${specificityPct}%`,
    answer: posteriorPct,
    formattedAnswer: `${formatEs(posteriorPct, 1)}%`,
    exactNote: `Con ${population} personas: ${truePositives} VP y ${falsePositives} FP (${totalPositives} positivos totales).`,
    steps,
    visual,
    visualSummary: {
      population,
      truePositives,
      falsePositives,
      falseNegatives,
      trueNegatives,
      posteriorPct,
    },
  };
}

function generateBayesVisual(difficulty: Difficulty) {
  let prev = 5;
  let sens = 90;
  let spec = 90;
  if (difficulty === 1) {
    prev = [10, 20, 25][randInt(0, 2)];
    sens = 90;
    spec = 90;
  } else if (difficulty === 2) {
    prev = [5, 10, 15, 20][randInt(0, 3)];
    sens = [80, 90, 95][randInt(0, 2)];
    spec = [80, 90, 95][randInt(0, 2)];
  } else if (difficulty === 3) {
    prev = randInt(2, 15);
    sens = randInt(75, 96);
    spec = randInt(75, 95);
  } else if (difficulty === 4) {
    prev = randInt(1, 12);
    sens = randInt(70, 99);
    spec = randInt(70, 98);
  } else {
    prev = randInt(1, 30);
    sens = randInt(60, 99);
    spec = randInt(60, 99);
  }

  const trace = solveBayesVisual({ a: prev, b: sens, c: spec });
  return {
    inputs: { a: prev, b: sens, c: spec },
    prompt: `Prev ${prev}%, Sens ${sens}%, Esp ${spec}% → P(real | +) %`,
    answer: trace.answer,
  };
}

/* ============================================================================
 * 2. Combinatoria y Triángulo de Pascal
 * ========================================================================== */
function factorial(n: number): number {
  let acc = 1;
  for (let i = 2; i <= n; i++) acc *= i;
  return acc;
}

function buildPascalRows(n: number): number[][] {
  const rows: number[][] = [];
  for (let r = 0; r <= n; r++) {
    const row: number[] = [];
    for (let c = 0; c <= r; c++) {
      if (c === 0 || c === r) row.push(1);
      else row.push(rows[r - 1][c - 1] + rows[r - 1][c]);
    }
    rows.push(row);
  }
  return rows;
}

function solveCombinatorics(inputs: MethodInputs): MethodTrace {
  const n = clamp(Math.round(inputs.a), 2, 10);
  const k = clamp(Math.round(inputs.b), 0, n);
  const modeNum = Math.round(inputs.c ?? 0) === 1 ? 1 : 0;
  const mode: 'combinations' | 'permutations' =
    modeNum === 1 ? 'permutations' : 'combinations';

  const pascalRows = buildPascalRows(n);
  const comb = pascalRows[n][k];
  const perm = factorial(n) / factorial(n - k);
  const result = mode === 'combinations' ? comb : perm;
  const kFact = factorial(k);

  const formulaText =
    mode === 'combinations'
      ? `C(${n}, ${k}) = ${n}! / (${k}! · ${n - k}!) = ${result}`
      : `P(${n}, ${k}) = ${n}! / ${n - k}! = ${result}`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: mode === 'combinations' ? 'El orden NO importa (nCr)' : 'El orden SÍ importa (nPr)',
      narration:
        mode === 'combinations'
          ? `Elegimos ${k} elementos de ${n} sin importar el orden en que salgan (como formar un equipo o una mano de cartas).`
          : `Elegimos ${k} elementos de ${n} y los ordenamos en posiciones distintas (como un podio o una contraseña sin repetir).`,
      expression: mode === 'combinations' ? `n = ${n}, k = ${k} → C(${n}, ${k})` : `n = ${n}, k = ${k} → P(${n}, ${k})`,
      runningValue: n,
      highlightKey: 'mode',
      visualData: { n, k, mode },
    },
    {
      index: 1,
      title: `Calcula primero las opciones ordenadas P(${n}, ${k})`,
      narration: `Para el primer puesto hay ${n} opciones, para el segundo ${n - 1}, y así durante ${k} elecciones seguidas.`,
      expression:
        k === 0
          ? `P(${n}, 0) = 1`
          : `${Array.from({ length: k }, (_, i) => n - i).join(' × ')} = ${perm}`,
      runningValue: perm,
      highlightKey: 'perm',
      visualData: { perm, k },
    },
    {
      index: 2,
      title:
        mode === 'combinations'
          ? `Divide entre ${k}! = ${kFact} para quitar repeticiones de orden`
          : 'Mantén el total porque cada orden es único',
      narration:
        mode === 'combinations'
          ? `Cada grupo de ${k} elementos puede ordenarse de ${k}! = ${kFact} maneras iguales. Dividimos ${perm} ÷ ${kFact} = ${comb}, que coincide con la fila ${n}, posición ${k} de Pascal.`
          : `Al importar el orden, no dividimos entre ${k}!. El resultado exacto es ${perm}, equivalente a C(${n}, ${k}) × ${k}! = ${comb} × ${kFact}.`,
      expression: formulaText,
      runningValue: result,
      highlightKey: 'done',
      visualData: { result, comb, perm, kFact },
    },
  ];

  const visual: CombinatoricsPascalData = {
    kind: 'combinatorics-pascal',
    n,
    k,
    mode,
    result,
    pascalRows,
    formulaText,
  };

  return {
    methodId: 'prob-combinatorics',
    visualizer: 'combinatorics-pascal',
    inputs: { a: n, b: k, c: modeNum },
    problemText: mode === 'combinations' ? `C(${n}, ${k})` : `P(${n}, ${k})`,
    answer: result,
    formattedAnswer: formatEs(result, 0),
    exactNote:
      mode === 'combinations'
        ? `En el triángulo de Pascal, fila ${n}, columna ${k} vale exactamente ${comb}.`
        : `Relación clave: P(${n}, ${k}) = C(${n}, ${k}) × ${k}! = ${comb} × ${kFact}.`,
    steps,
    visual,
    visualSummary: { n, k, mode, result, comb, perm },
  };
}

function generateCombinatorics(difficulty: Difficulty) {
  const maxN: Record<Difficulty, number> = { 1: 5, 2: 6, 3: 8, 4: 9, 5: 10 };
  const n = randInt(2, maxN[difficulty]);
  const maxK = difficulty <= 2 ? Math.min(3, n) : difficulty <= 4 ? Math.min(5, n) : n;
  const k = randInt(1, maxK);
  const modeNum = difficulty === 1 ? 0 : randInt(0, 1);
  const trace = solveCombinatorics({ a: n, b: k, c: modeNum });
  return {
    inputs: { a: n, b: k, c: modeNum },
    prompt: modeNum === 0 ? `Combinaciones C(${n}, ${k})` : `Permutaciones P(${n}, ${k})`,
    answer: trace.answer,
  };
}

/* ============================================================================
 * 3. Valor Esperado y Centro de Masas
 * ========================================================================== */
function solveExpectedValue(inputs: MethodInputs): MethodTrace {
  const winVal = clamp(Math.round(inputs.a), 1, 500);
  const probPct = clamp(Math.round(inputs.b), 5, 95);
  const lossMag = clamp(Math.round(inputs.c ?? 30), 1, 500);

  const failPct = 100 - probPct;
  const p = probPct / 100;
  const q = failPct / 100;

  const evRaw = p * winVal + q * -lossMag;
  const varRaw = p * Math.pow(winVal - evRaw, 2) + q * Math.pow(-lossMag - evRaw, 2);
  const stdRaw = Math.sqrt(Math.max(0, varRaw));

  const expectedValue = Number(evRaw.toFixed(2));
  const variance = Number(varRaw.toFixed(2));
  const stdDev = Number(stdRaw.toFixed(2));

  const gainPart = Number((p * winVal).toFixed(2));
  const lossPart = Number((q * lossMag).toFixed(2));

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Aporte esperado de ganar',
      narration: `Si aciertas ganas +${winVal} con probabilidad del ${probPct}% (${formatEs(p, 2)}). Ese lado aporta +${formatEs(gainPart)} de media por intento.`,
      expression: `+${winVal} × ${formatEs(p, 2)} = +${formatEs(gainPart)}`,
      runningValue: gainPart,
      highlightKey: 'win',
      visualData: { winVal, probPct, gainPart },
    },
    {
      index: 1,
      title: 'Aporte esperado de fallar',
      narration: `Si fallas pierdes ${lossMag} con probabilidad complementaria del ${failPct}% (${formatEs(q, 2)}). Ese lado tira hacia abajo en −${formatEs(lossPart)}.`,
      expression: `−${lossMag} × ${formatEs(q, 2)} = −${formatEs(lossPart)}`,
      runningValue: -lossPart,
      highlightKey: 'loss',
      visualData: { lossMag, failPct, lossPart },
    },
    {
      index: 2,
      title: 'Centro de masas: Valor Esperado E[X]',
      narration: `El valor esperado es el punto donde se equilibra la balanza entre ambos premios: ${formatEs(gainPart)} − ${formatEs(lossPart)} = ${formatEs(expectedValue)}. ${expectedValue > 0 ? 'A largo plazo te favorece.' : expectedValue < 0 ? 'A largo plazo pierdes.' : 'Es un juego totalmente justo.'}`,
      expression: `E[X] = ${formatEs(gainPart)} − ${formatEs(lossPart)} = ${formatEs(expectedValue)}`,
      runningValue: expectedValue,
      highlightKey: 'ev',
      visualData: { expectedValue },
    },
    {
      index: 3,
      title: 'Volatilidad: varianza y desviación típica',
      narration: `Aunque la media sea ${formatEs(expectedValue)}, cada intento oscila. La varianza es ${formatEs(variance)} y la desviación típica σ = ${formatEs(stdDev)}.`,
      expression: `σ = √${formatEs(variance)} = ${formatEs(stdDev)}`,
      runningValue: stdDev,
      highlightKey: 'spread',
      visualData: { variance, stdDev },
    },
  ];

  const visual: ExpectedValueData = {
    kind: 'expected-value',
    outcomes: [
      { label: 'Éxito', value: winVal, probPct },
      { label: 'Fallo', value: -lossMag, probPct: failPct },
    ],
    expectedValue,
    variance,
    stdDev,
  };

  return {
    methodId: 'prob-expected-value',
    visualizer: 'expected-value',
    inputs: { a: winVal, b: probPct, c: lossMag },
    problemText: `E[X]: +${winVal} (${probPct}%) vs −${lossMag} (${failPct}%)`,
    answer: expectedValue,
    formattedAnswer: formatEs(expectedValue),
    exactNote: `Varianza = ${formatEs(variance)} · Desviación típica σ = ${formatEs(stdDev)}.`,
    steps,
    visual,
    visualSummary: { expectedValue, variance, stdDev, probPct, failPct },
  };
}

function generateExpectedValue(difficulty: Difficulty) {
  let win = 100;
  let prob = 50;
  let loss = 40;
  if (difficulty === 1) {
    win = [20, 40, 60, 100][randInt(0, 3)];
    prob = [50, 25, 20, 10][randInt(0, 3)];
    loss = [10, 20, 30][randInt(0, 2)];
  } else if (difficulty === 2) {
    win = randInt(3, 20) * 10;
    prob = [10, 20, 25, 30, 40, 50, 60, 75, 80][randInt(0, 8)];
    loss = randInt(1, 10) * 10;
  } else if (difficulty === 3) {
    win = randInt(4, 30) * 10;
    prob = randInt(2, 18) * 5;
    loss = randInt(2, 20) * 10;
  } else if (difficulty === 4) {
    win = randInt(25, 350);
    prob = randInt(10, 90);
    loss = randInt(15, 250);
  } else {
    win = randInt(50, 500);
    prob = randInt(5, 95);
    loss = randInt(20, 450);
  }

  const trace = solveExpectedValue({ a: win, b: prob, c: loss });
  return {
    inputs: { a: win, b: prob, c: loss },
    prompt: `E[X] si ganas +${win} (${prob}%) o pierdes −${loss} (${100 - prob}%)`,
    answer: trace.answer,
  };
}

/* ============================================================================
 * 4. Campana de Gauss, Z-Score y Mediana vs Media
 * ========================================================================== */
/**
 * Aproximación de Abramowitz & Stegun (7.1.26) para erf(x), error < 1.5e-7.
 */
function erfApprox(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const t = 1 / (1 + p * ax);
  const poly = (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t;
  const y = 1 - poly * Math.exp(-ax * ax);
  return sign * y;
}

function normalCdf(z: number): number {
  return 0.5 * (1 + erfApprox(z / Math.SQRT2));
}

function solveNormalDistribution(inputs: MethodInputs): MethodTrace {
  const mean = clamp(Math.round(inputs.a), 0, 200);
  const stdDev = clamp(Math.round(inputs.b), 1, 30);
  const targetX = clamp(Math.round(inputs.c ?? mean + stdDev), 0, 260);

  const zRaw = (targetX - mean) / stdDev;
  const zScore = Number(zRaw.toFixed(2));
  const approxPercentile = Number((normalCdf(zRaw) * 100).toFixed(1));

  const band68: [number, number] = [mean - stdDev, mean + stdDev];
  const band95: [number, number] = [mean - 2 * stdDev, mean + 2 * stdDev];

  // Ejemplo ilustrativo de sensibilidad a valores extremos (4 datos cerca de μ + 1 extremo)
  const outlier = mean + stdDev * 10;
  const sampleSorted = [mean - stdDev, mean - Math.round(stdDev / 2), mean, mean + stdDev, outlier];
  const medianExample = sampleSorted[2];
  const outlierMeanExample = Number(
    (sampleSorted.reduce((s, v) => s + v, 0) / sampleSorted.length).toFixed(1)
  );

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Centra y mide en desviaciones típicas (Z-score)',
      narration: `Restamos la media μ = ${mean} al valor x = ${targetX} y dividimos entre σ = ${stdDev}. Un valor de z = ${formatEs(zScore)} significa que está a ${formatEs(Math.abs(zScore))} desviaciones ${zScore >= 0 ? 'por encima' : 'por debajo'} del centro.`,
      expression: `z = (${targetX} − ${mean}) / ${stdDev} = ${formatEs(zScore)}`,
      runningValue: zScore,
      highlightKey: 'zscore',
      visualData: { zScore, mean, stdDev, targetX },
    },
    {
      index: 1,
      title: 'Regla empírica 68–95–99,7',
      narration: `Alrededor del 68% de los datos caen en [${band68[0]}, ${band68[1]}] (±1σ) y cerca del 95% en [${band95[0]}, ${band95[1]}] (±2σ).`,
      expression: `68%: [${band68[0]}, ${band68[1]}] · 95%: [${band95[0]}, ${band95[1]}]`,
      runningValue: `${band68[0]}..${band68[1]}`,
      highlightKey: 'bands',
      visualData: { band68, band95 },
    },
    {
      index: 2,
      title: `Percentil acumulado bajo la campana: ${formatEs(approxPercentile, 1)}%`,
      narration: `Usando la función de error erf(z/√2), el área acumulada a la izquierda de x = ${targetX} es aproximadamente el ${formatEs(approxPercentile, 1)}% de la población.`,
      expression: `Φ(${formatEs(zScore)}) ≈ ${formatEs(approxPercentile, 1)}%`,
      runningValue: approxPercentile,
      highlightKey: 'percentile',
      visualData: { approxPercentile },
    },
    {
      index: 3,
      title: 'Mediana vs Media ante un valor extremo',
      narration: `Si añadimos un dato extremo (${outlier}) al grupo, la mediana sigue firme en ${medianExample}, mientras la media se dispara hasta ${formatEs(outlierMeanExample, 1)}.`,
      expression: `Mediana = ${medianExample} · Media con extremo = ${formatEs(outlierMeanExample, 1)}`,
      runningValue: medianExample,
      highlightKey: 'outlier',
      visualData: { medianExample, outlierMeanExample, outlier },
    },
  ];

  const visual: NormalCurveData = {
    kind: 'normal-curve',
    mean,
    stdDev,
    targetX,
    zScore,
    approxPercentile,
    medianExample,
    outlierMeanExample,
    band68,
    band95,
  };

  return {
    methodId: 'stat-distributions',
    visualizer: 'normal-curve',
    inputs: { a: mean, b: stdDev, c: targetX },
    problemText: `N(${mean}, ${stdDev}²) → percentil de x = ${targetX}`,
    answer: approxPercentile,
    formattedAnswer: `${formatEs(approxPercentile, 1)}%`,
    exactNote: `z = ${formatEs(zScore)} · 68% en [${band68[0]}, ${band68[1]}] · 95% en [${band95[0]}, ${band95[1]}].`,
    steps,
    visual,
    visualSummary: { zScore, approxPercentile, band68, band95 },
  };
}

function generateNormalDistribution(difficulty: Difficulty) {
  let mean = 100;
  let stdDev = 15;
  let k = 1;
  if (difficulty === 1) {
    mean = 100;
    stdDev = 15;
    k = [-1, 0, 1][randInt(0, 2)];
  } else if (difficulty === 2) {
    mean = [50, 100, 120][randInt(0, 2)];
    stdDev = [10, 15, 20][randInt(0, 2)];
    k = [-2, -1, 0, 1, 2][randInt(0, 4)];
  } else if (difficulty === 3) {
    mean = randInt(4, 15) * 10;
    stdDev = [5, 10, 15, 20][randInt(0, 3)];
    k = randInt(-2, 2);
  } else if (difficulty === 4) {
    mean = randInt(30, 170);
    stdDev = randInt(5, 25);
    const offset = randInt(-25, 25);
    const targetX = clamp(mean + offset, 0, 260);
    const trace = solveNormalDistribution({ a: mean, b: stdDev, c: targetX });
    return {
      inputs: { a: mean, b: stdDev, c: targetX },
      prompt: `Percentil de x=${targetX} en N(${mean}, ${stdDev}²)`,
      answer: trace.answer,
    };
  } else {
    mean = randInt(20, 180);
    stdDev = randInt(4, 30);
    const offset = randInt(-45, 45);
    const targetX = clamp(mean + offset, 0, 260);
    const trace = solveNormalDistribution({ a: mean, b: stdDev, c: targetX });
    return {
      inputs: { a: mean, b: stdDev, c: targetX },
      prompt: `Percentil de x=${targetX} en N(${mean}, ${stdDev}²)`,
      answer: trace.answer,
    };
  }

  const targetX = clamp(mean + k * stdDev, 0, 260);
  const trace = solveNormalDistribution({ a: mean, b: stdDev, c: targetX });
  return {
    inputs: { a: mean, b: stdDev, c: targetX },
    prompt: `Percentil de x=${targetX} en N(${mean}, ${stdDev}²)`,
    answer: trace.answer,
  };
}

/* ============================================================================
 * Exportación de los 4 métodos del pilar Probabilidad y Estadística
 * ========================================================================== */
export const PROBABILITY_METHODS: MathMethodDefinition[] = [
  {
    id: 'prob-bayes-visual',
    pillar: 'probability',
    name: 'Teorema de Bayes Visual (Frecuencias Naturales)',
    shortName: 'Bayes Visual',
    tagline: 'Descubre por qué un test del 95% puede fallar más de la mitad de las veces usando 1000 personas.',
    difficulty: 3,
    everydayScore: 5,
    visualizer: 'bayes-grid',
    inputSpecs: [
      { key: 'a', label: 'Prevalencia (%)', min: 1, max: 50, defaultValue: 5 },
      { key: 'b', label: 'Sensibilidad (%)', min: 50, max: 99, defaultValue: 95 },
      { key: 'c', label: 'Especificidad (%)', min: 50, max: 99, defaultValue: 90 },
    ],
    presets: [
      { label: 'Test médico clásico (5%)', inputs: { a: 5, b: 95, c: 90 } },
      { label: 'Enfermedad rara (1%)', inputs: { a: 1, b: 99, c: 95 } },
      { label: 'Filtro de spam (30%)', inputs: { a: 30, b: 90, c: 92 } },
      { label: 'Alta prevalencia (40%)', inputs: { a: 40, b: 85, c: 85 } },
    ],
    whenToUse: [
      'Interpretar pruebas médicas, filtros antispam o alertas de fraude sin caer en la falacia de la tasa base.',
      'Actualizar tu confianza cuando aparece nueva evidencia.',
      'Explicar Bayes en 30 segundos sin fórmulas intimidantes.',
    ],
    mentalTrigger: 'Imagina 1000 personas → separa sanos y enfermos → VP / (VP + FP).',
    formulaCard: 'P(A|+) = VP / (VP + FP)  ·  sobre N = 1000 personas',
    proTips: [
      'Nunca confundas sensibilidad P(+|A) con probabilidad posterior P(A|+).',
      'Cuando la prevalencia es muy baja, incluso pocos falsos positivos pueden superar a los verdaderos positivos.',
    ],
    schoolComparison: {
      schoolTitle: 'Fórmula algebraica de Bayes con decimales',
      schoolSteps: [
        'Escribir P(A|B) = [P(B|A)·P(A)] / [P(B|A)·P(A) + P(B|¬A)·P(¬A)].',
        'Multiplicar decimales pequeños como 0,01 × 0,99 y 0,99 × 0,05.',
      ],
      schoolCognitiveLoad: 'Fácil olvidar el segundo término del denominador y fallar por un factor de 10.',
      numeraAdvantage: 'Con frecuencias naturales sobre 1000 personas solo cuentas bolitas de dos colores.',
      mentalStepsSaved: 'Elimina decimales confusos y revela la intuición de inmediato.',
    },
    solve: solveBayesVisual,
    generateProblem: generateBayesVisual,
  },
  {
    id: 'prob-combinatorics',
    pillar: 'probability',
    name: 'Combinatoria y Triángulo de Pascal',
    shortName: 'Pascal / nCr',
    tagline: 'Cuenta grupos y ordenaciones al instante leyendo el triángulo de Pascal.',
    difficulty: 3,
    everydayScore: 4,
    visualizer: 'combinatorics-pascal',
    inputSpecs: [
      { key: 'a', label: 'Total (n)', min: 2, max: 10, defaultValue: 6 },
      { key: 'b', label: 'Elegidos (k)', min: 0, max: 10, defaultValue: 2, hint: 'Se ajusta automáticamente a ≤ n' },
      {
        key: 'c',
        label: 'Modo',
        min: 0,
        max: 1,
        step: 1,
        defaultValue: 0,
        options: [
          { value: 0, label: 'Combinaciones nCr' },
          { value: 1, label: 'Permutaciones nPr' },
        ],
      },
    ],
    presets: [
      { label: 'C(6, 2) = 15', inputs: { a: 6, b: 2, c: 0 } },
      { label: 'P(6, 2) = 30', inputs: { a: 6, b: 2, c: 1 } },
      { label: 'C(8, 3) = 56', inputs: { a: 8, b: 3, c: 0 } },
      { label: 'C(10, 5) = 252', inputs: { a: 10, b: 5, c: 0 } },
    ],
    whenToUse: [
      'Contar saludos, parejas de torneo, manos de cartas o combinaciones de ingredientes.',
      'Diferenciar cuándo importa el orden (podio, PIN) y cuándo no (equipo, lotería).',
      'Expandir binomios (a + b)ⁿ leyendo los coeficientes en Pascal.',
    ],
    mentalTrigger: '¿Importa el orden? Sí → nPr. No → divide entre k! (nCr = fila n, col k de Pascal).',
    formulaCard: 'P(n,k) = n!/(n−k)!  ·  C(n,k) = P(n,k)/k!',
    proTips: [
      'Simetría instantánea: C(n, k) = C(n, n−k), así que C(10, 8) es tan fácil como C(10, 2) = 45.',
      'C(n, 2) = n·(n−1)/2 es el número de saludos entre n personas.',
    ],
    schoolComparison: {
      schoolTitle: 'Expandir factoriales gigantes y cancelar a mano',
      schoolSteps: [
        'Calcular 8! = 40320, 5! = 120 y 3! = 6.',
        'Dividir 40320 entre 720 arriesgando un error aritmético.',
      ],
      schoolCognitiveLoad: 'Memorizar letras sin entender por qué aparece k! en el denominador.',
      numeraAdvantage: 'Ves el producto truncado y su lugar exacto en el triángulo de Pascal.',
      mentalStepsSaved: 'Evita factoriales enormes y fija la simetría visual.',
    },
    solve: solveCombinatorics,
    generateProblem: generateCombinatorics,
  },
  {
    id: 'prob-expected-value',
    pillar: 'probability',
    name: 'Valor Esperado y Centro de Masas',
    shortName: 'Valor Esperado',
    tagline: 'Equilibra riesgo y recompensa como un punto físico de balance en la recta.',
    difficulty: 2,
    everydayScore: 5,
    visualizer: 'expected-value',
    inputSpecs: [
      { key: 'a', label: 'Ganancia si aciertas (+)', min: 1, max: 500, defaultValue: 100 },
      { key: 'b', label: 'Probabilidad éxito (%)', min: 5, max: 95, defaultValue: 30 },
      { key: 'c', label: 'Pérdida si fallas (−)', min: 1, max: 500, defaultValue: 30 },
    ],
    presets: [
      { label: 'Apuesta favorable (+100, 30%)', inputs: { a: 100, b: 30, c: 30 } },
      { label: 'Moneda justa (+50 vs −50)', inputs: { a: 50, b: 50, c: 50 } },
      { label: 'Riesgo alto (+400, 10%)', inputs: { a: 400, b: 10, c: 50 } },
      { label: 'Conservadora (+40, 80%)', inputs: { a: 40, b: 80, c: 120 } },
    ],
    whenToUse: [
      'Evaluar inversiones, seguros, promociones, juegos o decisiones con incertidumbre.',
      'Entender por qué una opción con menos probabilidad puede valer más a largo plazo.',
      'Medir volatilidad con varianza y desviación típica.',
    ],
    mentalTrigger: 'E[X] = (ganancia × p) − (pérdida × (1 − p)) es el punto donde se equilibra la balanza.',
    formulaCard: 'E[X] = p·G − (1−p)·P  ·  σ = (G + P)·√(p·(1−p))',
    proTips: [
      'Para dos resultados, σ tiene un atajo mágico: amplitud total (G + P) por √(p·q).',
      'Un E[X] positivo no garantiza ganar esta vez; garantiza ganar en el promedio de muchos intentos.',
    ],
    schoolComparison: {
      schoolTitle: 'Tablas rígidas de variables aleatorias',
      schoolSteps: [
        'Construir columnas xi, P(xi), xi·P(xi) y (xi−μ)²·P(xi) sin contexto visual.',
        'Perder la intuición de qué significa el número final para decidir.',
      ],
      schoolCognitiveLoad: 'Cálculo mecánico sin sensación de equilibrio ni riesgo.',
      numeraAdvantage: 'La balanza visual muestra al instante hacia qué lado se inclina el juego a largo plazo.',
      mentalStepsSaved: 'Evalúa cualquier apuesta o decisión en dos productos cortos.',
    },
    solve: solveExpectedValue,
    generateProblem: generateExpectedValue,
  },
  {
    id: 'stat-distributions',
    pillar: 'probability',
    name: 'Campana de Gauss, Z-Score y Mediana vs Media',
    shortName: 'Campana Gauss',
    tagline: 'Traduce cualquier dato a desviaciones típicas y percentiles con la regla 68–95–99,7.',
    difficulty: 3,
    everydayScore: 5,
    visualizer: 'normal-curve',
    inputSpecs: [
      { key: 'a', label: 'Media (μ)', min: 0, max: 200, defaultValue: 100 },
      { key: 'b', label: 'Desviación típica (σ)', min: 1, max: 30, defaultValue: 15 },
      { key: 'c', label: 'Valor a evaluar (x)', min: 0, max: 260, defaultValue: 115 },
    ],
    presets: [
      { label: 'CI = 115 (z = +1)', inputs: { a: 100, b: 15, c: 115 } },
      { label: 'CI = 130 (z = +2)', inputs: { a: 100, b: 15, c: 130 } },
      { label: 'En la media (z = 0)', inputs: { a: 100, b: 15, c: 100 } },
      { label: 'Cola baja (z = −1)', inputs: { a: 100, b: 15, c: 85 } },
    ],
    whenToUse: [
      'Interpretar notas estandarizadas, tiempos de entrega, alturas o métricas de rendimiento.',
      'Saber de un vistazo qué tan raro es un resultado mirando su Z-score.',
      'Elegir mediana en lugar de media cuando hay salarios o precios extremos.',
    ],
    mentalTrigger: 'z = (x − μ)/σ · 0 → 50% · +1 → 84,1% · +2 → 97,7% · −1 → 15,9%.',
    formulaCard: 'z = (x − μ) / σ  ·  68% ±1σ · 95% ±2σ · 99,7% ±3σ',
    proTips: [
      'Memoriza solo tres hitos: z = 0 (50%), z = +1 (84%) y z = +2 (97,7%); por simetría tienes los negativos.',
      'Si entra un multimillonario a una cafetería, la media se dispara pero la mediana casi no se mueve.',
    ],
    schoolComparison: {
      schoolTitle: 'Buscar áreas en tablas PDF impresas',
      schoolSteps: [
        'Calcular z con dos decimales y rastrear fila/columna en una tabla de valores crudos.',
        'Olvidar qué significa realmente estar a ±1σ o ±2σ.',
      ],
      schoolCognitiveLoad: 'Ceguera geométrica frente a la forma de la distribución.',
      numeraAdvantage: 'Ves la campana, las bandas 68/95 y el contraste mediana vs media en un mismo gráfico.',
      mentalStepsSaved: 'Estimación rápida de percentiles sin tablas.',
    },
    solve: solveNormalDistribution,
    generateProblem: generateNormalDistribution,
  },
];
