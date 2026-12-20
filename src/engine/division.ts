import type {
  ChunkingDivisionData,
  Difficulty,
  DivisibilityCheck,
  DivisionChunk,
  FractionButterflyData,
  MathMethodDefinition,
  MethodInputs,
  MethodTrace,
  ModWheelData,
  RatioScaleData,
  TraceStep,
} from '../types/math';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatEs(n: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4 }).format(n);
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

/* ============================================================================
 * 1. División por Fragmentación (Chunking)
 * ========================================================================== */
function solveChunking(inputs: MethodInputs): MethodTrace {
  const dividend = Math.max(0, Math.round(inputs.a));
  const divisor = Math.round(inputs.b);
  if (divisor <= 0) {
    throw new Error('El divisor debe ser un entero positivo mayor que 0.');
  }

  const friendlyMultipliers = [5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
  const chunks: DivisionChunk[] = [];
  let remaining = dividend;
  let quotient = 0;
  let stepIndex = 1;

  while (remaining >= divisor) {
    let picked = 1;
    for (const m of friendlyMultipliers) {
      if (m * divisor <= remaining) {
        picked = m;
        break;
      }
    }
    const chunkValue = picked * divisor;
    const remainingAfter = remaining - chunkValue;
    chunks.push({
      multiplier: picked,
      chunkValue,
      remainingAfter,
      label: `${picked} × ${divisor} = ${chunkValue}`,
      stepIndex: stepIndex++,
    });
    quotient += picked;
    remaining = remainingAfter;
  }

  const remainder = remaining;
  const decimalExact = dividend / divisor;
  const formattedAnswer =
    remainder === 0 ? formatEs(quotient) : `${formatEs(quotient)} (r ${remainder})`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Divide restando bloques amigables',
      narration: `Queremos saber cuántos grupos de ${divisor} caben en ${dividend}. En lugar de adivinar dígito a dígito, quitamos grandes bloques fáciles (100×, 50×, 20×, 10×, 5×, 2×, 1×).`,
      expression: `${dividend} ÷ ${divisor}`,
      runningValue: `Pendiente: ${dividend}`,
      highlightKey: 'intro',
      visualData: { dividend, divisor },
    },
  ];

  let accQuotient = 0;
  chunks.forEach((chunk) => {
    accQuotient += chunk.multiplier;
    steps.push({
      index: chunk.stepIndex,
      title: `Retira un bloque de ${chunk.multiplier} × ${divisor}`,
      narration: `Sabemos fácil que ${chunk.multiplier} × ${divisor} = ${chunk.chunkValue}. Restamos ese bloque y nos queda ${chunk.remainingAfter}. Llevamos ${accQuotient} en el cociente.`,
      expression: `${chunk.remainingAfter + chunk.chunkValue} − ${chunk.chunkValue} = ${chunk.remainingAfter}  (+${chunk.multiplier})`,
      runningValue: accQuotient,
      highlightKey: `chunk-${chunk.stepIndex - 1}`,
      visualData: { chunkIndex: chunk.stepIndex - 1, multiplier: chunk.multiplier, remainingAfter: chunk.remainingAfter },
    });
  });

  if (chunks.length === 0) {
    steps.push({
      index: 1,
      title: 'El dividendo es menor que el divisor',
      narration: `No cabe ningún grupo completo de ${divisor} en ${dividend}, así que el cociente es 0 y todo (${remainder}) queda como resto.`,
      expression: `${dividend} = 0 × ${divisor} + ${remainder}`,
      runningValue: 0,
      highlightKey: 'done',
      visualData: { quotient: 0, remainder },
    });
  } else {
    const sumExpr = chunks.map((c) => c.multiplier).join(' + ');
    steps.push({
      index: chunks.length + 1,
      title: 'Suma todos los bloques extraídos',
      narration:
        remainder === 0
          ? `Al sumar los bloques (${sumExpr}) obtenemos el cociente exacto: ${quotient}.`
          : `Los bloques suman ${sumExpr} = ${quotient}, con un resto indivisible de ${remainder} (en decimal: ${formatEs(Number(decimalExact.toFixed(4)))}).`,
      expression:
        remainder === 0
          ? `${sumExpr} = ${quotient}`
          : `${sumExpr} = ${quotient}, resto ${remainder}`,
      runningValue: formattedAnswer,
      highlightKey: 'done',
      visualData: { quotient, remainder },
    });
  }

  const visual: ChunkingDivisionData = {
    kind: 'chunking-division',
    dividend,
    divisor,
    chunks,
    quotient,
    remainder,
  };

  return {
    methodId: 'div-chunking',
    visualizer: 'chunking-division',
    inputs: { a: dividend, b: divisor },
    problemText: `${dividend} ÷ ${divisor}`,
    answer: quotient,
    formattedAnswer,
    exactNote:
      remainder > 0
        ? `Cociente entero: ${quotient} con resto ${remainder} (exacto en decimal: ${formatEs(Number(decimalExact.toFixed(4)))}).`
        : undefined,
    steps,
    visual,
    visualSummary: {
      chunkCount: chunks.length,
      quotient,
      remainder,
    },
  };
}

/* ============================================================================
 * 2. Escala Proporcional y Atajos ÷5, ÷25, ÷125
 * ========================================================================== */
function detectScaleRule(dividend: number, divisor: number): {
  factor: number;
  scaledDividend: number;
  scaledDivisor: number;
  shortcutLabel: string;
  explanation: string;
} {
  const directShortcuts: Record<number, { factor: number; label: string; exp: string }> = {
    5: { factor: 2, label: '×2 arriba y abajo (÷10)', exp: 'Multiplicamos ambos por 2 para dividir entre 10 (solo corre la coma 1 lugar).' },
    25: { factor: 4, label: '×4 arriba y abajo (÷100)', exp: 'Multiplicamos ambos por 4 para dividir entre 100 (corre la coma 2 lugares).' },
    125: { factor: 8, label: '×8 arriba y abajo (÷1000)', exp: 'Multiplicamos ambos por 8 para dividir entre 1000 (corre la coma 3 lugares).' },
    50: { factor: 2, label: '×2 arriba y abajo (÷100)', exp: 'Multiplicamos ambos por 2 para convertir ÷50 en ÷100.' },
    20: { factor: 5, label: '×5 arriba y abajo (÷100)', exp: 'Multiplicamos ambos por 5 para convertir ÷20 en ÷100.' },
    4: { factor: 25, label: '×25 arriba y abajo (÷100)', exp: 'Multiplicamos ambos por 25 para convertir ÷4 en ÷100.' },
    8: { factor: 125, label: '×125 arriba y abajo (÷1000)', exp: 'Multiplicamos ambos por 125 para convertir ÷8 en ÷1000.' },
    2: { factor: 5, label: '×5 arriba y abajo (÷10)', exp: 'Multiplicamos ambos por 5 para convertir ÷2 en ÷10.' },
    250: { factor: 4, label: '×4 arriba y abajo (÷1000)', exp: 'Multiplicamos ambos por 4 para convertir ÷250 en ÷1000.' },
    500: { factor: 2, label: '×2 arriba y abajo (÷1000)', exp: 'Multiplicamos ambos por 2 para convertir ÷500 en ÷1000.' },
    15: { factor: 2, label: '×2 arriba y abajo (÷30)', exp: 'Doblamos ambos para pasar de ÷15 a ÷30 (primero ÷3, luego corre la coma).' },
  };

  if (directShortcuts[divisor]) {
    const s = directShortcuts[divisor];
    return {
      factor: s.factor,
      scaledDividend: dividend * s.factor,
      scaledDivisor: divisor * s.factor,
      shortcutLabel: s.label,
      explanation: s.exp,
    };
  }

  // Ending in 5 (odd multiple of 5) -> ×2 creates a multiple of 10
  if (divisor % 5 === 0 && divisor % 10 !== 0) {
    return {
      factor: 2,
      scaledDividend: dividend * 2,
      scaledDivisor: divisor * 2,
      shortcutLabel: `×2 arriba y abajo (÷${divisor * 2})`,
      explanation: `Al terminar el divisor en 5, doblar ambos lo convierte en un múltiplo limpio de 10 (${divisor * 2}).`,
    };
  }

  // Simplify by GCD
  const g = gcd(dividend, divisor);
  if (g > 1) {
    const scaledDividend = dividend / g;
    const scaledDivisor = divisor / g;
    return {
      factor: Number((1 / g).toFixed(4)),
      scaledDividend,
      scaledDivisor,
      shortcutLabel: `÷${g} arriba y abajo (simplificar MCD)`,
      explanation: `Ambos números comparten el factor común ${g}. Simplificar la fracción mantiene exactamente el mismo cociente.`,
    };
  }

  return {
    factor: 1,
    scaledDividend: dividend,
    scaledDivisor: divisor,
    shortcutLabel: 'Fracción irreducible (división directa)',
    explanation: `${dividend} y ${divisor} no comparten factores comunes ni admiten un atajo directo de potencia de 10.`,
  };
}

function solveScaling(inputs: MethodInputs): MethodTrace {
  const dividend = Math.round(inputs.a);
  const divisor = Math.round(inputs.b);
  if (divisor <= 0) {
    throw new Error('El divisor debe ser un entero positivo mayor que 0.');
  }

  const rule = detectScaleRule(dividend, divisor);
  const rawQuotient = dividend / divisor;
  const quotient = Number(rawQuotient.toFixed(4));
  const isClean = Math.abs(rawQuotient - quotient) < 1e-9;
  const exactQuotientText = isClean
    ? formatEs(quotient)
    : `≈ ${formatEs(quotient)}…`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Trata la división como una razón proporcional',
      narration: `Dividir ${dividend} entre ${divisor} equivale a la fracción ${dividend}/${divisor}. Si escalamos arriba y abajo por el mismo factor, el resultado no cambia.`,
      expression: `${dividend} / ${divisor}`,
      runningValue: `${dividend} ÷ ${divisor}`,
      highlightKey: 'intro',
      visualData: { dividend, divisor },
    },
    {
      index: 1,
      title: rule.shortcutLabel,
      narration: rule.explanation,
      expression: `${dividend} / ${divisor} = ${rule.scaledDividend} / ${rule.scaledDivisor}`,
      runningValue: `${rule.scaledDividend} ÷ ${rule.scaledDivisor}`,
      highlightKey: 'scale',
      visualData: {
        factor: rule.factor,
        scaledDividend: rule.scaledDividend,
        scaledDivisor: rule.scaledDivisor,
      },
    },
    {
      index: 2,
      title: 'Obtén el cociente al instante',
      narration: isClean
        ? `Ahora dividir ${rule.scaledDividend} entre ${rule.scaledDivisor} es inmediato: ${formatEs(quotient)}.`
        : `Dividimos ${rule.scaledDividend} entre ${rule.scaledDivisor} y obtenemos ${exactQuotientText}.`,
      expression: `${rule.scaledDividend} ÷ ${rule.scaledDivisor} = ${exactQuotientText}`,
      runningValue: exactQuotientText,
      highlightKey: 'done',
      visualData: { quotient },
    },
  ];

  const visual: RatioScaleData = {
    kind: 'ratio-scale',
    originalDividend: dividend,
    originalDivisor: divisor,
    factor: rule.factor,
    scaledDividend: rule.scaledDividend,
    scaledDivisor: rule.scaledDivisor,
    quotient,
    exactQuotientText,
    shortcutLabel: rule.shortcutLabel,
  };

  return {
    methodId: 'div-scaling',
    visualizer: 'ratio-scale',
    inputs: { a: dividend, b: divisor },
    problemText: `${dividend} ÷ ${divisor}`,
    answer: quotient,
    formattedAnswer: exactQuotientText,
    exactNote: isClean ? undefined : `Decimal periódico o largo redondeado a 4 cifras: ${exactQuotientText}.`,
    steps,
    visual,
    visualSummary: {
      factor: rule.factor,
      scaledDividend: rule.scaledDividend,
      scaledDivisor: rule.scaledDivisor,
      quotient,
    },
  };
}

/* ============================================================================
 * 3. Prueba del 9 y Divisibilidad Modular
 * ========================================================================== */
function mod9(n: number): number {
  const r = Math.round(n) % 9;
  return r < 0 ? r + 9 : r;
}

function sumOfDigits(n: number): number {
  return String(Math.abs(Math.round(n)))
    .split('')
    .reduce((acc, ch) => acc + Number(ch), 0);
}

function alternatingDigitSum(n: number): number {
  const digits = String(Math.abs(Math.round(n))).split('').map(Number);
  return digits.reduce((acc, d, idx) => acc + (idx % 2 === 0 ? d : -d), 0);
}

function buildDivisibilityChecks(n: number): DivisibilityCheck[] {
  const abs = Math.abs(Math.round(n));
  const last1 = abs % 10;
  const last2 = abs % 100;
  const last3 = abs % 1000;
  const dSum = sumOfDigits(abs);
  const altSum = alternatingDigitSum(abs);

  const div2 = abs % 2 === 0;
  const div3 = abs % 3 === 0;
  const div4 = abs % 4 === 0;
  const div5 = abs % 5 === 0;
  const div6 = div2 && div3;
  const div8 = abs % 8 === 0;
  const div9 = abs % 9 === 0;
  const div11 = abs % 11 === 0;

  return [
    {
      divisor: 2,
      divisible: div2,
      ruleText: div2
        ? `Termina en ${last1} (par).`
        : `Termina en ${last1} (impar).`,
    },
    {
      divisor: 3,
      divisible: div3,
      ruleText: `Suma de cifras = ${dSum} (${div3 ? 'múltiplo de 3' : 'no múltiplo de 3'}).`,
    },
    {
      divisor: 4,
      divisible: div4,
      ruleText: `Últimas 2 cifras: ${String(last2).padStart(2, '0')} (${div4 ? 'divisible entre 4' : 'no divisible entre 4'}).`,
    },
    {
      divisor: 5,
      divisible: div5,
      ruleText: div5
        ? `Termina en ${last1} (0 o 5).`
        : `Termina en ${last1} (distinto de 0 y 5).`,
    },
    {
      divisor: 6,
      divisible: div6,
      ruleText: div6
        ? 'Cumple la regla del 2 y del 3 a la vez.'
        : 'Debe ser divisible entre 2 y 3 simultáneamente.',
    },
    {
      divisor: 8,
      divisible: div8,
      ruleText: `Últimas 3 cifras: ${String(last3).padStart(3, '0')} (${div8 ? 'divisible entre 8' : 'no divisible entre 8'}).`,
    },
    {
      divisor: 9,
      divisible: div9,
      ruleText: `Suma de cifras = ${dSum} (${div9 ? 'múltiplo de 9' : 'no múltiplo de 9'}).`,
    },
    {
      divisor: 11,
      divisible: div11,
      ruleText: `Suma alterna = ${altSum} (${div11 ? 'múltiplo de 11' : 'no múltiplo de 11'}).`,
    },
  ];
}

function solveCastingNines(inputs: MethodInputs): MethodTrace {
  const a = Math.round(inputs.a);
  const b = Math.round(inputs.b);
  const product = a * b;

  const rootA = mod9(a);
  const rootB = mod9(b);
  const rootProductOfRoots = mod9(rootA * rootB);
  const rootActualProduct = mod9(product);
  const matches = rootProductOfRoots === rootActualProduct;
  const divisibilityChecks = buildDivisibilityChecks(a);
  const divisibleList = divisibilityChecks.filter((c) => c.divisible).map((c) => c.divisor);

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Reduce cada factor módulo 9',
      narration: `Sumamos las cifras de cada número descartando múltiplos de 9 (recuerda: 9 ≡ 0 en aritmética modular). Para ${a}, su raíz digital mod 9 es ${rootA}. Para ${b}, es ${rootB}.`,
      expression: `${a} ≡ ${rootA} (mod 9)  |  ${b} ≡ ${rootB} (mod 9)`,
      runningValue: `${rootA} y ${rootB}`,
      highlightKey: 'roots',
      visualData: { rootA, rootB },
    },
    {
      index: 1,
      title: 'Multiplica solo las raíces digitales',
      narration: `Multiplicamos los residuos pequeños: ${rootA} × ${rootB} = ${rootA * rootB}. Al volver a reducir mod 9 nos da ${rootProductOfRoots}.`,
      expression: `(${rootA} × ${rootB}) mod 9 = ${rootProductOfRoots}`,
      runningValue: rootProductOfRoots,
      highlightKey: 'product-of-roots',
      visualData: { raw: rootA * rootB, rootProductOfRoots },
    },
    {
      index: 2,
      title: 'Verifica contra el producto real',
      narration: `El producto exacto es ${a} × ${b} = ${product}. Su raíz digital mod 9 es ${rootActualProduct}. ${matches ? '¡Coincidencia perfecta! La prueba del 9 valida la operación.' : 'No coincide: indica un error.'}`,
      expression: `${product} ≡ ${rootActualProduct} (mod 9)  ${matches ? '=' : '≠'}  ${rootProductOfRoots}`,
      runningValue: rootActualProduct,
      highlightKey: 'verify',
      visualData: { product, rootActualProduct, matches },
    },
    {
      index: 3,
      title: `Escáner de divisibilidad de ${a}`,
      narration:
        divisibleList.length > 0
          ? `Además, ${a} es divisible exactamente entre: ${divisibleList.join(', ')}.`
          : `${a} no es divisible entre ninguno de los divisores clave (2, 3, 4, 5, 6, 8, 9, 11).`,
      expression: `Divisores exactos de ${a}: ${divisibleList.length > 0 ? divisibleList.join(', ') : 'ninguno de la lista'}`,
      runningValue: rootActualProduct,
      highlightKey: 'done',
      visualData: { divisibilityChecks },
    },
  ];

  const visual: ModWheelData = {
    kind: 'mod-wheel',
    a,
    b,
    product,
    rootA,
    rootB,
    rootProductOfRoots,
    rootActualProduct,
    matches,
    divisibilityChecks,
  };

  return {
    methodId: 'div-casting-nines',
    visualizer: 'mod-wheel',
    inputs: { a, b },
    problemText: `(${a} × ${b}) mod 9`,
    answer: rootActualProduct,
    formattedAnswer: String(rootActualProduct),
    exactNote:
      rootActualProduct === 0
        ? `En mod 9, un múltiplo exacto de 9 equivale a 0 (9 ≡ 0). Producto real: ${formatEs(product)}.`
        : `Raíz digital mod 9 del producto ${formatEs(product)} = ${rootActualProduct}.`,
    steps,
    visual,
    visualSummary: {
      rootA,
      rootB,
      rootActualProduct,
      matches,
      divisibleCount: divisibleList.length,
    },
  };
}

/* ============================================================================
 * 4. Fracciones Visuales y Método Mariposa
 * ========================================================================== */
function solveFractionButterfly(inputs: MethodInputs): MethodTrace {
  const numA = Math.round(inputs.a);
  const denA = Math.max(1, Math.round(inputs.b));
  const numB = Math.round(inputs.c ?? 1);
  const denB = Math.max(1, Math.round(inputs.d ?? 2));

  const wingLeft = numA * denB;
  const wingRight = numB * denA;
  const commonDen = denA * denB;
  const rawNumSum = wingLeft + wingRight;
  const g = gcd(rawNumSum, commonDen);
  const reducedNum = rawNumSum / g;
  const reducedDen = commonDen / g;
  const decimalResult = Number((reducedNum / reducedDen).toFixed(4));
  const answer = Number((reducedNum / reducedDen).toFixed(2));
  const formattedAnswer =
    reducedDen === 1 ? String(reducedNum) : `${reducedNum}/${reducedDen}`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Dibuja las alas de la mariposa',
      narration: `Para sumar ${numA}/${denA} + ${numB}/${denB} sin perder tiempo buscando el mínimo común múltiplo, cruzamos en diagonal formando dos alas de mariposa y multiplicamos abajo para la base común.`,
      expression: `${numA}/${denA} + ${numB}/${denB}`,
      runningValue: `${numA}×${denB} y ${numB}×${denA}`,
      highlightKey: 'intro',
      visualData: { numA, denA, numB, denB },
    },
    {
      index: 1,
      title: `Ala izquierda: ${numA} × ${denB} = ${wingLeft}`,
      narration: `Multiplicamos el numerador izquierdo (${numA}) por el denominador derecho (${denB}) y anotamos ${wingLeft} en la antena izquierda.`,
      expression: `${numA} × ${denB} = ${wingLeft}`,
      runningValue: wingLeft,
      highlightKey: 'wing-left',
      visualData: { wingLeft },
    },
    {
      index: 2,
      title: `Ala derecha: ${numB} × ${denA} = ${wingRight}`,
      narration: `Ahora multiplicamos el numerador derecho (${numB}) por el denominador izquierdo (${denA}) y anotamos ${wingRight} en la antena derecha.`,
      expression: `${numB} × ${denA} = ${wingRight}`,
      runningValue: `${wingLeft} + ${wingRight} = ${rawNumSum}`,
      highlightKey: 'wing-right',
      visualData: { wingRight, rawNumSum },
    },
    {
      index: 3,
      title: `Cuerpo inferior: ${denA} × ${denB} = ${commonDen}`,
      narration: `Multiplicamos los denominadores (${denA} × ${denB} = ${commonDen}) y sumamos las antenas (${wingLeft} + ${wingRight} = ${rawNumSum}). Obtenemos ${rawNumSum}/${commonDen}.`,
      expression: `(${wingLeft} + ${wingRight}) / (${denA} × ${denB}) = ${rawNumSum}/${commonDen}`,
      runningValue: `${rawNumSum}/${commonDen}`,
      highlightKey: 'combine',
      visualData: { commonDen, rawNumSum },
    },
    {
      index: 4,
      title: g > 1 ? `Simplifica dividiendo entre MCD = ${g}` : 'Fracción ya irreducible',
      narration:
        g > 1
          ? `Tanto ${rawNumSum} como ${commonDen} se dividen entre ${g}. El resultado simplificado es ${formattedAnswer} (≈ ${formatEs(decimalResult)}).`
          : `${rawNumSum} y ${commonDen} no comparten factores comunes (MCD = 1), así que la respuesta exacta es ${formattedAnswer} (≈ ${formatEs(decimalResult)}).`,
      expression: `${rawNumSum}/${commonDen} = ${formattedAnswer} ≈ ${formatEs(decimalResult)}`,
      runningValue: formattedAnswer,
      highlightKey: 'done',
      visualData: { reducedNum, reducedDen, g, decimalResult },
    },
  ];

  const visual: FractionButterflyData = {
    kind: 'fraction-butterfly',
    numA,
    denA,
    numB,
    denB,
    wingLeft,
    wingRight,
    commonDen,
    rawNumSum,
    gcd: g,
    reducedNum,
    reducedDen,
    decimalResult,
  };

  return {
    methodId: 'frac-visual-butterfly',
    visualizer: 'fraction-butterfly',
    inputs: { a: numA, b: denA, c: numB, d: denB },
    problemText: `${numA}/${denA} + ${numB}/${denB}`,
    answer,
    formattedAnswer,
    exactNote: `Fracción exacta: ${formattedAnswer} · Decimal: ${formatEs(decimalResult)}${g > 1 ? ` (simplificada por MCD ${g})` : ''}.`,
    steps,
    visual,
    visualSummary: {
      wingLeft,
      wingRight,
      commonDen,
      formattedAnswer,
      decimalResult,
    },
  };
}

function generateChunking(difficulty: Difficulty) {
  const ranges: Record<Difficulty, [[number, number], [number, number]]> = {
    1: [[4, 15], [3, 9]],
    2: [[12, 30], [6, 12]],
    3: [[18, 48], [8, 16]],
    4: [[25, 85], [12, 24]],
    5: [[40, 140], [15, 36]],
  };
  const [[qMin, qMax], [dMin, dMax]] = ranges[difficulty];
  const divisor = randInt(dMin, dMax);
  const quotient = randInt(qMin, qMax);
  const dividend = quotient * divisor;
  return { inputs: { a: dividend, b: divisor }, prompt: `${dividend} ÷ ${divisor}`, answer: quotient };
}

function generateScaling(difficulty: Difficulty) {
  const divisorsByDiff: Record<Difficulty, number[]> = {
    1: [5, 2],
    2: [5, 25, 20, 50],
    3: [5, 25, 125, 15],
    4: [25, 125, 4, 8, 250],
    5: [125, 25, 15, 35, 45],
  };
  const divs = divisorsByDiff[difficulty];
  const divisor = divs[randInt(0, divs.length - 1)];
  const mult = difficulty <= 2 ? randInt(4, 24) : randInt(12, 65);
  const dividend = divisor === 125 ? randInt(3, 30) * 125 : divisor === 25 ? randInt(4, 48) * 25 : mult * (divisor === 15 ? 15 : 5);
  const exact = Number((dividend / divisor).toFixed(4));
  return { inputs: { a: dividend, b: divisor }, prompt: `${dividend} ÷ ${divisor}`, answer: exact };
}

function generateCastingNines(difficulty: Difficulty) {
  const ranges: Record<Difficulty, [number, number]> = {
    1: [12, 65],
    2: [24, 145],
    3: [112, 489],
    4: [250, 999],
    5: [512, 4500],
  };
  const [min, max] = ranges[difficulty];
  const a = randInt(min, max);
  const b = randInt(Math.max(11, Math.floor(min * 0.6)), Math.min(max, 999));
  const ans = mod9(a * b);
  return { inputs: { a, b }, prompt: `(${a} × ${b}) mod 9`, answer: ans };
}

function generateFractionButterfly(difficulty: Difficulty) {
  const maxDenByDiff: Record<Difficulty, number> = {
    1: 5,
    2: 8,
    3: 10,
    4: 12,
    5: 16,
  };
  const maxDen = maxDenByDiff[difficulty];
  const b = randInt(2, maxDen);
  let d = randInt(2, maxDen);
  if (d === b) d = (d % maxDen) + 2 > maxDen ? 2 : d + 1;
  const a = randInt(1, Math.max(2, b + (difficulty >= 4 ? 3 : -1)));
  const c = randInt(1, Math.max(2, d + (difficulty >= 4 ? 3 : -1)));
  const val = Number((a / b + c / d).toFixed(2));
  return { inputs: { a, b, c, d }, prompt: `${a}/${b} + ${c}/${d}`, answer: val };
}

export const DIVISION_METHODS: MathMethodDefinition[] = [
  {
    id: 'div-chunking',
    pillar: 'division',
    name: 'División por Fragmentación',
    shortName: 'Fragmentar',
    tagline: 'Resta grandes bloques fáciles hasta agotar el dividendo.',
    difficulty: 2,
    everydayScore: 5,
    visualizer: 'chunking-division',
    inputSpecs: [
      { key: 'a', label: 'Dividendo', min: 10, max: 9999, defaultValue: 432 },
      { key: 'b', label: 'Divisor', min: 2, max: 99, defaultValue: 12 },
    ],
    presets: [
      { label: '432 ÷ 12', inputs: { a: 432, b: 12 } },
      { label: '168 ÷ 6', inputs: { a: 168, b: 6 } },
      { label: '756 ÷ 18', inputs: { a: 756, b: 18 } },
      { label: '437 ÷ 12 (resto)', inputs: { a: 437, b: 12 } },
    ],
    whenToUse: [
      'Repartir cuentas, cajas o recursos entre varias personas sin lápiz ni papel.',
      'Cuando no recuerdas la tabla exacta de un divisor de 2 cifras como 12, 16 o 18.',
      'Al comprobar estimaciones de cuántas veces cabe un gasto en un presupuesto.',
    ],
    mentalTrigger: 'Multiplica el divisor por 10, 20, 50 o 5 y ve restando esos bloques cómodos.',
    schoolComparison: {
      schoolTitle: 'Casita de división larga tradicional',
      schoolSteps: [
        'Toma 43, busca un dígito que multiplicado por 12 se acerque a 43.',
        'Escribe 3, resta 36, baja el 2.',
        'Busca un dígito para 72: escribe 6, resta 72.',
      ],
      schoolCognitiveLoad: 'Mecánica y frágil: si te equivocas en un solo dígito, se arruina toda la cadena.',
      numeraAdvantage: 'Usas bloques seguros que ya dominas: 20×12=240, 10×12=120, 5×12=60, 1×12=12 → 36.',
      mentalStepsSaved: 'Cero riesgo de "pasarte" al adivinar cifras.',
    },
    solve: solveChunking,
    generateProblem: generateChunking,
  },
  {
    id: 'div-scaling',
    pillar: 'division',
    name: 'Escala Proporcional (÷5, ÷25, ÷125)',
    shortName: 'Escala ÷5/25',
    tagline: 'Multiplica arriba y abajo para dividir solo entre 10, 100 o 1000.',
    difficulty: 2,
    everydayScore: 5,
    visualizer: 'ratio-scale',
    inputSpecs: [
      { key: 'a', label: 'Dividendo', min: 10, max: 5000, defaultValue: 235 },
      { key: 'b', label: 'Divisor', min: 2, max: 250, defaultValue: 5 },
    ],
    presets: [
      { label: '235 ÷ 5', inputs: { a: 235, b: 5 } },
      { label: '450 ÷ 25', inputs: { a: 450, b: 25 } },
      { label: '3000 ÷ 125', inputs: { a: 3000, b: 125 } },
      { label: '180 ÷ 15', inputs: { a: 180, b: 15 } },
    ],
    whenToUse: [
      'Siempre que dividas entre 5 (×2), 25 (×4), 125 (×8), 20 (×5) o 50 (×2).',
      'Al dividir una cuenta entre 5 amigos: solo dóblala y corre la coma un lugar.',
      'Fracciones con factores comunes grandes que puedes simplificar de un vistazo.',
    ],
    mentalTrigger: '÷5 → doble y ÷10 | ÷25 → ×4 y ÷100 | ÷125 → ×8 y ÷1000.',
    schoolComparison: {
      schoolTitle: 'División larga estándar',
      schoolSteps: [
        'Divide 45 entre 25 = 1, sobra 20.',
        'Baja el 0 → 200.',
        'Divide 200 entre 25 = 8.',
      ],
      schoolCognitiveLoad: 'Obstruye el atajo proporcional obvio.',
      numeraAdvantage: '450 ÷ 25 → (450 × 4) ÷ 100 = 1800 ÷ 100 = 18.',
      mentalStepsSaved: 'Divide solo corriendo el punto decimal.',
    },
    solve: solveScaling,
    generateProblem: generateScaling,
  },
  {
    id: 'div-casting-nines',
    pillar: 'division',
    name: 'Prueba del 9 y Divisibilidad Modular',
    shortName: 'Prueba del 9',
    tagline: 'Detecta errores en segundos con raíces digitales mod 9 y escanea 8 divisores.',
    difficulty: 2,
    everydayScore: 4,
    visualizer: 'mod-wheel',
    inputSpecs: [
      { key: 'a', label: 'Primer número', min: 1, max: 9999, defaultValue: 378 },
      { key: 'b', label: 'Segundo número', min: 1, max: 9999, defaultValue: 46 },
    ],
    presets: [
      { label: '378 × 46', inputs: { a: 378, b: 46 } },
      { label: '123 × 456', inputs: { a: 123, b: 456 } },
      { label: '924 × 17', inputs: { a: 924, b: 17 } },
      { label: '1331 × 25', inputs: { a: 1331, b: 25 } },
    ],
    whenToUse: [
      'Para comprobar rápidamente cualquier multiplicación grande sin repetir todo el cálculo.',
      'Cuando quieres saber si un número es divisible entre 2, 3, 4, 5, 6, 8, 9 u 11 de un vistazo.',
      'Fundamento de la aritmética modular usada en criptografía y códigos de control (IBAN, DNI).',
    ],
    mentalTrigger: 'Suma las cifras tachando los 9 (9 ≡ 0) y multiplica solo las raíces digitales.',
    schoolComparison: {
      schoolTitle: 'Repetir la multiplicación completa para revisar',
      schoolSteps: [
        'Vuelve a hacer toda la multiplicación desde cero esperando no repetir el mismo fallo.',
        'Prueba a dividir manualmente entre 3, 4, 8 o 9.',
      ],
      schoolCognitiveLoad: 'Lenta y propensa a repetir el mismo despiste mental.',
      numeraAdvantage: 'En 3 segundos reduces todo al reloj del 9 (0..8) y verificas la coherencia.',
      mentalStepsSaved: 'Comprobación instantánea con sumas de un solo dígito.',
    },
    solve: solveCastingNines,
    generateProblem: generateCastingNines,
  },
  {
    id: 'frac-visual-butterfly',
    pillar: 'division',
    name: 'Fracciones Visuales y Método Mariposa',
    shortName: 'Mariposa',
    tagline: 'Suma cualquier par de fracciones cruzando dos alas y simplificando al instante.',
    difficulty: 2,
    everydayScore: 5,
    visualizer: 'fraction-butterfly',
    inputSpecs: [
      { key: 'a', label: 'Numerador A', min: 1, max: 50, defaultValue: 2 },
      { key: 'b', label: 'Denominador A', min: 1, max: 24, defaultValue: 3 },
      { key: 'c', label: 'Numerador B', min: 1, max: 50, defaultValue: 3 },
      { key: 'd', label: 'Denominador B', min: 1, max: 24, defaultValue: 4 },
    ],
    presets: [
      { label: '2/3 + 3/4', inputs: { a: 2, b: 3, c: 3, d: 4 } },
      { label: '1/2 + 1/3', inputs: { a: 1, b: 2, c: 1, d: 3 } },
      { label: '3/5 + 1/6', inputs: { a: 3, b: 5, c: 1, d: 6 } },
      { label: '1/4 + 1/6', inputs: { a: 1, b: 4, c: 1, d: 6 } },
    ],
    whenToUse: [
      'Al sumar fracciones con denominadores distintos en cocina, bricolaje o cálculo rápido.',
      'Cuando los denominadores son primos entre sí (3 y 4, 2 y 5, 5 y 6).',
      'Siempre que busques una imagen mental inmediata de cómo se combinan partes de un todo.',
    ],
    mentalTrigger: 'Multiplica en cruz (alas), suma arriba y multiplica los dos de abajo.',
    schoolComparison: {
      schoolTitle: 'Factorizar primos para hallar el m.c.m.',
      schoolSteps: [
        'Descompón cada denominador en factores primos.',
        'Calcula el m.c.m. y divide/multiplica cada numerador.',
        'Suma y simplifica.',
      ],
      schoolCognitiveLoad: 'Varios pasos abstractos antes de poder sumar un solo número.',
      numeraAdvantage: '2×4=8, 3×3=9, abajo 3×4=12 → (8+9)/12 = 17/12.',
      mentalStepsSaved: 'Un patrón visual imposible de olvidar.',
    },
    solve: solveFractionButterfly,
    generateProblem: generateFractionButterfly,
  },
];
