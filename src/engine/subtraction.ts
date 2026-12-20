import type {
  Difficulty,
  MathMethodDefinition,
  MethodInputs,
  MethodTrace,
  NumberLineJump,
  NumberLineJumpData,
  TraceStep,
  VedicComplementData,
  VedicDigitPair,
} from '../types/math';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatEs(n: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4 }).format(n);
}

function buildForwardJumps(start: number, target: number): NumberLineJump[] {
  const jumps: NumberLineJump[] = [];
  if (target <= start) return jumps;

  let current = start;

  // Climb to friendly milestones first (10, 100, 1000)
  const units = ((current % 10) + 10) % 10;
  if (units !== 0) {
    const step = 10 - units;
    if (current + step <= target) {
      jumps.push({ from: current, to: current + step, delta: step, label: `+${step} (a decena)` });
      current += step;
    }
  }

  const tens = ((current % 100) + 100) % 100;
  if (tens !== 0) {
    const step = 100 - tens;
    if (current + step <= target) {
      jumps.push({ from: current, to: current + step, delta: step, label: `+${step} (a centena)` });
      current += step;
    }
  }

  const hundreds = ((current % 1000) + 1000) % 1000;
  if (hundreds !== 0) {
    const step = 1000 - hundreds;
    if (current + step <= target) {
      jumps.push({ from: current, to: current + step, delta: step, label: `+${step} (a millar)` });
      current += step;
    }
  }

  // Big stride down by thousands, hundreds, tens, units
  for (const unit of [1000, 100, 10, 1]) {
    const rem = target - current;
    if (rem >= unit) {
      const stride = Math.floor(rem / unit) * unit;
      if (stride > 0) {
        const label =
          unit === 1000
            ? `+${stride}`
            : unit === 100
            ? `+${stride}`
            : unit === 10
            ? `+${stride}`
            : `+${stride}`;
        jumps.push({ from: current, to: current + stride, delta: stride, label });
        current += stride;
      }
    }
  }

  return jumps;
}

function solveShopkeeper(inputs: MethodInputs): MethodTrace {
  const a = Math.round(inputs.a);
  const b = Math.round(inputs.b);
  const result = a - b;

  const isNegative = a < b;
  const low = Math.min(a, b);
  const high = Math.max(a, b);
  const jumps = buildForwardJumps(low, high);

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Convierte la resta en un viaje hacia adelante',
      narration: isNegative
        ? `Como ${a} es menor que ${b}, la diferencia es negativa. Saltamos de ${low} hasta ${high} y anteponemos el signo menos.`
        : `En vez de quitar ${b} hacia atrás, imagina que eres un cajero dando el cambio desde ${b} hasta ${a}. ¡Sumar siempre es más rápido que restar!`,
      expression: `${b} + ? = ${a}`,
      runningValue: 0,
      highlightKey: 'start',
      visualData: { start: low, target: high },
    },
  ];

  let totalJump = 0;
  jumps.forEach((jump, idx) => {
    totalJump += jump.delta;
    steps.push({
      index: idx + 1,
      title: `Salto ${idx + 1}: de ${jump.from} a ${jump.to}`,
      narration: `Avanzamos +${jump.delta} para aterrizar cómodamente en ${jump.to}. Llevamos acumulado ${totalJump}.`,
      expression: `${jump.from} + ${jump.delta} = ${jump.to} (acumulado: ${totalJump})`,
      runningValue: totalJump,
      highlightKey: `jump-${idx}`,
      visualData: { jumpIndex: idx, from: jump.from, to: jump.to, delta: jump.delta },
    });
  });

  if (jumps.length === 0) {
    steps.push({
      index: 1,
      title: 'Sin distancia que recorrer',
      narration: `${a} y ${b} son exactamente iguales, así que la diferencia es 0.`,
      expression: `${a} − ${b} = 0`,
      runningValue: 0,
      highlightKey: 'done',
      visualData: { result: 0 },
    });
  } else {
    const sumExpr = jumps.map((j) => j.delta).join(' + ');
    steps.push({
      index: jumps.length + 1,
      title: 'Suma los saltos realizados',
      narration: isNegative
        ? `La distancia es ${sumExpr} = ${totalJump}. Como ${a} < ${b}, el resultado exacto es ${result}.`
        : `Solo sumamos los saltos amigables: ${sumExpr} = ${result}. ¡Cero llevadas!`,
      expression: isNegative
        ? `−(${sumExpr}) = ${result}`
        : `${sumExpr} = ${result}`,
      runningValue: result,
      highlightKey: 'done',
      visualData: { result },
    });
  }

  const visual: NumberLineJumpData = {
    kind: 'number-line-jump',
    variant: 'shopkeeper',
    originalMinuend: a,
    originalSubtrahend: b,
    jumps,
    result,
  };

  return {
    methodId: 'sub-shopkeeper',
    visualizer: 'number-line-jump',
    inputs: { a, b },
    problemText: `${a} − ${b}`,
    answer: result,
    formattedAnswer: formatEs(result),
    exactNote: isNegative ? 'El minuendo es menor que el sustraendo: resultado negativo.' : undefined,
    steps,
    visual,
    visualSummary: {
      jumpCount: jumps.length,
      result,
    },
  };
}

function computeVedicDigits(value: number, width: number): VedicDigitPair[] {
  const str = String(Math.abs(Math.round(value))).padStart(width, '0');
  const rawDigits = str.split('').map(Number);

  // Locate rightmost non-zero digit index
  let firstNonZeroIdx = -1;
  for (let i = rawDigits.length - 1; i >= 0; i--) {
    if (rawDigits[i] !== 0) {
      firstNonZeroIdx = i;
      break;
    }
  }

  return rawDigits.map((d, i) => {
    if (firstNonZeroIdx === -1 || i > firstNonZeroIdx) {
      return {
        position: i,
        topDigit: d,
        baseRule: 10 as const,
        complement: 0,
        isFirstNonZeroFromRight: false,
      };
    }
    if (i === firstNonZeroIdx) {
      return {
        position: i,
        topDigit: d,
        baseRule: 10 as const,
        complement: 10 - d,
        isFirstNonZeroFromRight: true,
      };
    }
    return {
      position: i,
      topDigit: d,
      baseRule: 9 as const,
      complement: 9 - d,
      isFirstNonZeroFromRight: false,
    };
  });
}

function isExactPowerOf10(n: number): boolean {
  if (n < 10) return false;
  let temp = n;
  while (temp > 1) {
    if (temp % 10 !== 0) return false;
    temp /= 10;
  }
  return temp === 1;
}

function trailingZeros(n: number): number {
  if (n === 0) return 0;
  let z = 0;
  let temp = Math.abs(n);
  while (temp % 10 === 0) {
    z++;
    temp /= 10;
  }
  return z;
}

function solveVedic910(inputs: MethodInputs): MethodTrace {
  const a = Math.round(inputs.a);
  const b = Math.round(inputs.b);
  const result = a - b;

  // Handle degenerate / negative cases cleanly while remaining 100% exact
  if (a < b || b <= 0) {
    const absB = Math.max(0, Math.abs(b));
    const width = Math.max(String(absB).length, 1);
    const powerBase = Math.pow(10, width);
    const digits = computeVedicDigits(absB, width);
    const visual: VedicComplementData = {
      kind: 'vedic-complement',
      minuend: a,
      subtrahend: b,
      powerBase,
      digits,
      result,
    };
    const steps: TraceStep[] = [
      {
        index: 0,
        title: 'Evaluación directa',
        narration:
          b === 0
            ? `Restar 0 deja el minuendo intacto: ${a}.`
            : `Como ${a} es menor que ${b}, calculamos la distancia exacta y asignamos signo negativo.`,
        expression: `${a} − ${b} = ${result}`,
        runningValue: result,
        highlightKey: 'done',
        visualData: { result },
      },
    ];
    return {
      methodId: 'sub-vedic-9-10',
      visualizer: 'vedic-complement',
      inputs: { a, b },
      problemText: `${a} − ${b}`,
      answer: result,
      formattedAnswer: formatEs(result),
      exactNote: a < b ? 'Minuendo menor que el sustraendo: resultado negativo.' : undefined,
      steps,
      visual,
      visualSummary: { powerBase, result },
    };
  }

  // Case 1: Exact power of 10 (e.g. 1000 - 367)
  if (isExactPowerOf10(a)) {
    const k = trailingZeros(a);
    const powerBase = a;
    const digits = computeVedicDigits(b, k);
    const compStr = digits.map((d) => d.complement).join('');

    const steps: TraceStep[] = [
      {
        index: 0,
        title: 'Aplica el sutra "Todos de 9 y el último de 10"',
        narration: `El minuendo ${a} es una potencia exacta de 10. Alineamos ${String(b).padStart(k, '0')} con ${k} dígitos y calculamos el complemento de cada cifra de izquierda a derecha.`,
        expression: `${a} − ${String(b).padStart(k, '0')}`,
        runningValue: '',
        highlightKey: 'intro',
        visualData: { powerBase, digits },
      },
    ];

    digits.forEach((pair, idx) => {
      const partial = digits
        .slice(0, idx + 1)
        .map((d) => d.complement)
        .join('');
      const isTrailingZero = !pair.isFirstNonZeroFromRight && pair.baseRule === 10;
      steps.push({
        index: idx + 1,
        title: isTrailingZero
          ? `Cero final: baja directo`
          : pair.isFirstNonZeroFromRight
          ? `Última cifra no nula: de 10`
          : `Cifra ${idx + 1}: de 9`,
        narration: isTrailingZero
          ? `El cero final a la derecha simplemente baja como 0.`
          : `${pair.baseRule} − ${pair.topDigit} = ${pair.complement}.`,
        expression: isTrailingZero ? `0 → 0` : `${pair.baseRule} − ${pair.topDigit} = ${pair.complement}`,
        runningValue: partial,
        highlightKey: `digit-${idx}`,
        visualData: { position: pair.position, complement: pair.complement },
      });
    });

    steps.push({
      index: digits.length + 1,
      title: 'Lee la respuesta directamente',
      narration: `Unimos los complementos (${compStr}) y obtenemos exactamente ${result}. ¡Sin pedir prestado una sola vez!`,
      expression: `${a} − ${b} = ${result}`,
      runningValue: result,
      highlightKey: 'done',
      visualData: { result },
    });

    const visual: VedicComplementData = {
      kind: 'vedic-complement',
      minuend: a,
      subtrahend: b,
      powerBase,
      digits,
      result,
    };

    return {
      methodId: 'sub-vedic-9-10',
      visualizer: 'vedic-complement',
      inputs: { a, b },
      problemText: `${a} − ${b}`,
      answer: result,
      formattedAnswer: formatEs(result),
      steps,
      visual,
      visualSummary: { powerBase, leadingResultDigit: undefined, result },
    };
  }

  // Case 2: Multiple of a power of 10 (e.g. 3000 - 462, 500 - 137, 5000 - 2462)
  const tz = trailingZeros(a);
  if (tz >= 1) {
    const powerBase = Math.pow(10, tz);
    const prefix = Math.floor(a / powerBase);
    const bHigh = Math.floor(b / powerBase);
    const bLow = b % powerBase;

    const leadingResultDigit = bLow > 0 ? prefix - bHigh - 1 : prefix - bHigh;
    const digits = computeVedicDigits(bLow, tz);
    const compNum = bLow === 0 ? 0 : powerBase - bLow;
    const compStr = String(compNum).padStart(tz, '0');

    const steps: TraceStep[] = [
      {
        index: 0,
        title: `Separa el bloque de ${powerBase}`,
        narration:
          bLow > 0
            ? `${a} tiene ${tz} cero(s) al final. Restamos ${bHigh > 0 ? `${bHigh} + 1` : '1'} al prefijo ${prefix} (queda ${leadingResultDigit}) y aplicamos el truco de 9 y 10 a ${String(bLow).padStart(tz, '0')}.`
            : `${a} y ${b} terminan ambos en ${tz} ceros. Solo restamos los prefijos: ${prefix} − ${bHigh} = ${leadingResultDigit}.`,
        expression:
          bLow > 0
            ? `${prefix} − ${bHigh} − 1 = ${leadingResultDigit}  |  ${powerBase} − ${String(bLow).padStart(tz, '0')}`
            : `(${prefix} − ${bHigh}) × ${powerBase} = ${result}`,
        runningValue: leadingResultDigit,
        highlightKey: 'prefix',
        visualData: { prefix, bHigh, leadingResultDigit, powerBase },
      },
    ];

    if (bLow > 0) {
      digits.forEach((pair, idx) => {
        const isTrailingZero = !pair.isFirstNonZeroFromRight && pair.baseRule === 10;
        const partial =
          (leadingResultDigit > 0 ? String(leadingResultDigit) : '') +
          digits
            .slice(0, idx + 1)
            .map((d) => d.complement)
            .join('');
        steps.push({
          index: idx + 1,
          title: isTrailingZero
            ? 'Cero final: baja directo'
            : pair.isFirstNonZeroFromRight
            ? 'Última cifra no nula: de 10'
            : `Cifra ${idx + 1}: de 9`,
          narration: isTrailingZero
            ? 'El cero final baja directamente como 0.'
            : `${pair.baseRule} − ${pair.topDigit} = ${pair.complement}.`,
          expression: isTrailingZero ? '0 → 0' : `${pair.baseRule} − ${pair.topDigit} = ${pair.complement}`,
          runningValue: partial,
          highlightKey: `digit-${idx}`,
          visualData: { position: pair.position, complement: pair.complement },
        });
      });
    }

    steps.push({
      index: steps.length,
      title: 'Une el prefijo con el complemento',
      narration: `Juntamos ${leadingResultDigit} con ${compStr} y obtenemos exactamente ${result}.`,
      expression: `${a} − ${b} = ${result}`,
      runningValue: result,
      highlightKey: 'done',
      visualData: { result },
    });

    const visual: VedicComplementData = {
      kind: 'vedic-complement',
      minuend: a,
      subtrahend: b,
      powerBase,
      leadingResultDigit,
      digits,
      result,
    };

    return {
      methodId: 'sub-vedic-9-10',
      visualizer: 'vedic-complement',
      inputs: { a, b },
      problemText: `${a} − ${b}`,
      answer: result,
      formattedAnswer: formatEs(result),
      exactNote: `Aplicado con prefijo ${leadingResultDigit} sobre base ${powerBase}.`,
      steps,
      visual,
      visualSummary: { powerBase, leadingResultDigit, result },
    };
  }

  // Case 3: General arbitrary minuend and subtrahend (100% exact via complement + tail)
  const bLen = Math.max(String(b).length, 1);
  const powerBase = Math.pow(10, bLen);
  const tail = a % powerBase;
  const aBase = a - tail;
  const leadingResultDigit = aBase >= powerBase ? Math.floor(aBase / powerBase) - 1 : undefined;
  const digits = computeVedicDigits(b, bLen);
  const complementVal = powerBase - b;
  const adjustedBefore = a - powerBase;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Encuentra el complemento védico del sustraendo',
      narration: `${a} no es un múltiplo redondo de ${powerBase}, así que usamos la identidad exacta: ${a} − ${b} = (${a} − ${powerBase}) + (${powerBase} − ${b}).`,
      expression: `${a} − ${b} = (${adjustedBefore}) + (${powerBase} − ${b})`,
      runningValue: adjustedBefore,
      highlightKey: 'intro',
      visualData: { powerBase, tail, adjustedBefore },
    },
  ];

  digits.forEach((pair, idx) => {
    const isTrailingZero = !pair.isFirstNonZeroFromRight && pair.baseRule === 10;
    steps.push({
      index: idx + 1,
      title: isTrailingZero
        ? 'Cero final: baja directo'
        : pair.isFirstNonZeroFromRight
        ? 'Última cifra no nula: de 10'
        : `Cifra ${idx + 1}: de 9`,
      narration: isTrailingZero
        ? 'El cero final se conserva como 0.'
        : `${pair.baseRule} − ${pair.topDigit} = ${pair.complement}.`,
      expression: isTrailingZero ? '0 → 0' : `${pair.baseRule} − ${pair.topDigit} = ${pair.complement}`,
      runningValue: digits
        .slice(0, idx + 1)
        .map((d) => d.complement)
        .join(''),
      highlightKey: `digit-${idx}`,
      visualData: { position: pair.position, complement: pair.complement },
    });
  });

  steps.push({
    index: digits.length + 1,
    title: 'Combina el complemento con el resto del minuendo',
    narration: `El complemento de ${b} respecto a ${powerBase} es ${complementVal}. Al sumarlo con ${adjustedBefore}, obtenemos exactamente ${result}.`,
    expression: `${adjustedBefore} + ${complementVal} = ${result}`,
    runningValue: result,
    highlightKey: 'done',
    visualData: { result, complementVal, adjustedBefore },
  });

  const visual: VedicComplementData = {
    kind: 'vedic-complement',
    minuend: a,
    subtrahend: b,
    powerBase,
    leadingResultDigit,
    digits,
    result,
  };

  return {
    methodId: 'sub-vedic-9-10',
    visualizer: 'vedic-complement',
    inputs: { a, b },
    problemText: `${a} − ${b}`,
    answer: result,
    formattedAnswer: formatEs(result),
    exactNote: `Minuendo arbitrario: se calculó complemento a ${powerBase} (${complementVal}) y se ajustó con ${adjustedBefore}.`,
    steps,
    visual,
    visualSummary: { powerBase, complementVal, adjustedBefore, result },
  };
}

function chooseConstantShift(subtrahend: number): { shift: number; label: string } {
  const candidates: Array<{ shift: number; base: number; score: number }> = [];

  for (const base of [10, 100, 1000]) {
    if (subtrahend < base && base > 100) continue;
    if (subtrahend < base / 2 && base > 10) continue;
    const rem = ((subtrahend % base) + base) % base;
    if (rem === 0) continue;
    const up = base - rem;
    const down = -rem;
    const bonus = base === 1000 ? 0.25 : base === 100 ? 0.45 : 1;
    // Slight preference for positive shifts (easier mentally for most learners)
    candidates.push({ shift: up, base, score: up * bonus });
    candidates.push({ shift: down, base, score: Math.abs(down) * bonus * 1.15 });
  }

  if (candidates.length === 0) {
    return { shift: 0, label: 'ya es un número redondo' };
  }

  candidates.sort((x, y) => x.score - y.score);
  const best = candidates[0];
  const sign = best.shift > 0 ? `+${best.shift}` : `−${Math.abs(best.shift)}`;
  return {
    shift: best.shift,
    label: `${sign} para llegar a múltiplo de ${best.base}`,
  };
}

function solveConstantDiff(inputs: MethodInputs): MethodTrace {
  const a = Math.round(inputs.a);
  const b = Math.round(inputs.b);
  const result = a - b;

  const { shift, label } = chooseConstantShift(b);
  const shiftedMinuend = a + shift;
  const shiftedSubtrahend = b + shift;

  const low = Math.min(shiftedMinuend, shiftedSubtrahend);
  const high = Math.max(shiftedMinuend, shiftedSubtrahend);
  const jumps = buildForwardJumps(low, high);

  const shiftSignText = shift > 0 ? `+${shift}` : shift < 0 ? `−${Math.abs(shift)}` : '+0';

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Visualiza la distancia en la recta',
      narration: `Una resta es simplemente la distancia entre ${b} y ${a}. Si ambos se mueven exactamente lo mismo, la distancia entre ellos no cambia ni un milímetro.`,
      expression: `${a} − ${b}`,
      runningValue: `${shiftedMinuend} − ${shiftedSubtrahend}`,
      highlightKey: 'intro',
      visualData: { originalMinuend: a, originalSubtrahend: b },
    },
    {
      index: 1,
      title:
        shift === 0
          ? 'El sustraendo ya es cómodo'
          : `Desplaza ambos números ${shiftSignText}`,
      narration:
        shift === 0
          ? `${b} ya es un número redondo, así que podemos restar directamente.`
          : `Aplicamos ${shiftSignText} a ambos (${label}). Así ${b} pasa a ${shiftedSubtrahend} y ${a} pasa a ${shiftedMinuend}.`,
      expression: `(${a} ${shiftSignText}) − (${b} ${shiftSignText}) = ${shiftedMinuend} − ${shiftedSubtrahend}`,
      runningValue: `${shiftedMinuend} − ${shiftedSubtrahend}`,
      highlightKey: 'shift',
      visualData: { shiftAmount: shift, shiftedMinuend, shiftedSubtrahend },
    },
    {
      index: 2,
      title: 'Calcula la nueva resta trivial',
      narration: `Ahora restar ${shiftedSubtrahend} a ${shiftedMinuend} sale al instante: ${result}.`,
      expression: `${shiftedMinuend} − ${shiftedSubtrahend} = ${result}`,
      runningValue: result,
      highlightKey: 'done',
      visualData: { result },
    },
  ];

  const visual: NumberLineJumpData = {
    kind: 'number-line-jump',
    variant: 'constant-shift',
    originalMinuend: a,
    originalSubtrahend: b,
    shiftAmount: shift,
    shiftedMinuend,
    shiftedSubtrahend,
    jumps,
    result,
  };

  return {
    methodId: 'sub-constant-diff',
    visualizer: 'number-line-jump',
    inputs: { a, b },
    problemText: `${a} − ${b}`,
    answer: result,
    formattedAnswer: formatEs(result),
    steps,
    visual,
    visualSummary: {
      shiftAmount: shift,
      shiftedMinuend,
      shiftedSubtrahend,
      result,
    },
  };
}

function generateShopkeeper(difficulty: Difficulty) {
  const ranges: Record<Difficulty, [number, number]> = {
    1: [40, 100],
    2: [100, 300],
    3: [300, 1000],
    4: [1000, 4000],
    5: [2500, 9999],
  };
  const [min, max] = ranges[difficulty];
  const a = randInt(min, max);
  const b = randInt(Math.max(10, Math.floor(min * 0.2)), a - 5);
  return { inputs: { a, b }, prompt: `${a} − ${b}`, answer: a - b };
}

function generateVedic910(difficulty: Difficulty) {
  let a: number;
  if (difficulty === 1) a = 100;
  else if (difficulty === 2) a = randInt(1, 5) * 100;
  else if (difficulty === 3) a = 1000;
  else if (difficulty === 4) a = randInt(2, 9) * 1000;
  else a = 10000;

  const b = randInt(Math.max(11, Math.floor(a * 0.05)), a - 11);
  return { inputs: { a, b }, prompt: `${a} − ${b}`, answer: a - b };
}

function generateConstantDiff(difficulty: Difficulty) {
  let b: number;
  let a: number;
  if (difficulty <= 2) {
    const base = randInt(2, 7) * 10;
    b = base - randInt(1, 3);
    a = randInt(b + 12, b + 65);
  } else if (difficulty === 3) {
    const base = randInt(2, 6) * 100;
    b = base - randInt(1, 9);
    a = randInt(b + 45, Math.min(999, b + 490));
  } else if (difficulty === 4) {
    const base = randInt(3, 15) * 100;
    b = base - randInt(1, 14);
    a = randInt(b + 120, Math.min(4999, b + 1500));
  } else {
    const base = randInt(1, 6) * 1000;
    b = base - randInt(2, 35);
    a = randInt(b + 250, Math.min(9999, b + 3500));
  }
  return { inputs: { a, b }, prompt: `${a} − ${b}`, answer: a - b };
}

export const SUBTRACTION_METHODS: MathMethodDefinition[] = [
  {
    id: 'sub-shopkeeper',
    pillar: 'subtraction',
    name: 'Salto hacia Adelante (Cajero)',
    shortName: 'Cajero',
    tagline: 'Da el cambio saltando a números redondos en lugar de restar hacia atrás.',
    difficulty: 1,
    everydayScore: 5,
    visualizer: 'number-line-jump',
    inputSpecs: [
      { key: 'a', label: 'Minuendo', min: 10, max: 9999, defaultValue: 1000 },
      { key: 'b', label: 'Sustraendo', min: 0, max: 9998, defaultValue: 367 },
    ],
    presets: [
      { label: '100 − 37', inputs: { a: 100, b: 37 } },
      { label: '1000 − 367', inputs: { a: 1000, b: 367 } },
      { label: '520 − 185', inputs: { a: 520, b: 185 } },
      { label: '2000 − 748', inputs: { a: 2000, b: 748 } },
    ],
    whenToUse: [
      'Al comprobar el cambio de una compra con billetes redondos (10, 20, 50, 100).',
      'Cualquier resta donde contar hacia adelante te resulte más natural que quitar.',
      'Diferencias de tiempo, páginas leídas o kilómetros restantes.',
    ],
    mentalTrigger: 'Pregúntate: "¿cuánto le falta a b para alcanzar a a?"',
    schoolComparison: {
      schoolTitle: 'Resta tradicional con llevadas encadenadas',
      schoolSteps: [
        '0 − 7 no puedo, pido al 0, que pide al 0, que pide al 1...',
        '10 − 7 = 3.',
        '9 − 6 = 3.',
        '9 − 3 = 6.',
      ],
      schoolCognitiveLoad: 'Muy alta: los ceros en cascada son la causa número uno de errores en restas escolares.',
      numeraAdvantage: 'De 367 saltas +3 (370), +30 (400) y +600 (1000). Resultado: 633.',
      mentalStepsSaved: 'Cero préstamos; solo sumas redondas.',
    },
    solve: solveShopkeeper,
    generateProblem: generateShopkeeper,
  },
  {
    id: 'sub-vedic-9-10',
    pillar: 'subtraction',
    name: 'Complementos Védicos (9 y 10)',
    shortName: 'Védico 9-10',
    tagline: 'Resta a 100, 1000 o 10000 en un abrir y cerrar de ojos.',
    difficulty: 2,
    everydayScore: 4,
    visualizer: 'vedic-complement',
    inputSpecs: [
      { key: 'a', label: 'Minuendo', min: 10, max: 10000, defaultValue: 1000 },
      { key: 'b', label: 'Sustraendo', min: 1, max: 9999, defaultValue: 367 },
    ],
    presets: [
      { label: '1000 − 367', inputs: { a: 1000, b: 367 } },
      { label: '10000 − 4582', inputs: { a: 10000, b: 4582 } },
      { label: '3000 − 462', inputs: { a: 3000, b: 462 } },
      { label: '1000 − 360', inputs: { a: 1000, b: 360 } },
    ],
    whenToUse: [
      'Siempre que restes a 100, 1000, 10000 o a un múltiplo limpio como 3000 o 500.',
      'Para calcular rápidamente cuánto falta para completar un presupuesto redondo.',
      'Ideal cuando el sustraendo tiene muchas cifras.',
    ],
    mentalTrigger: 'De izquierda a derecha: cada cifra se resta de 9, y la última cifra no nula se resta de 10.',
    schoolComparison: {
      schoolTitle: 'Resta con préstamos múltiples sobre ceros',
      schoolSteps: [
        'Tacha el 1 y conviértelo en 0.',
        'Tacha los ceros y conviértelos en 9, 9 y 10.',
        'Resta cada columna de derecha a izquierda.',
      ],
      schoolCognitiveLoad: 'Tediosa y propensa a tachones cuando hay 4 o 5 ceros.',
      numeraAdvantage: 'Lees los complementos directamente de izquierda a derecha: 9−3=6, 9−6=3, 10−7=3 → 633.',
      mentalStepsSaved: 'Dictas el resultado cifra a cifra sin pausa.',
    },
    solve: solveVedic910,
    generateProblem: generateVedic910,
  },
  {
    id: 'sub-constant-diff',
    pillar: 'subtraction',
    name: 'Desplazamiento Constante',
    shortName: 'Desplazar',
    tagline: 'Mueve ambos números igual y convierte el sustraendo en un cero redondo.',
    difficulty: 1,
    everydayScore: 5,
    visualizer: 'number-line-jump',
    inputSpecs: [
      { key: 'a', label: 'Minuendo', min: 10, max: 9999, defaultValue: 842 },
      { key: 'b', label: 'Sustraendo', min: 1, max: 9998, defaultValue: 397 },
    ],
    presets: [
      { label: '842 − 397', inputs: { a: 842, b: 397 } },
      { label: '73 − 28', inputs: { a: 73, b: 28 } },
      { label: '1254 − 698', inputs: { a: 1254, b: 698 } },
      { label: '514 − 103', inputs: { a: 514, b: 103 } },
    ],
    whenToUse: [
      'El sustraendo termina en 7, 8, 9 (o 1, 2, 3) y está pegado a una decena o centena.',
      'Precios que terminan en 99, 98 o 95.',
      'Cuando prefieres convertir una resta difícil en una resta limpia de centenas.',
    ],
    mentalTrigger: 'Suma lo mismo arriba y abajo para que el número de abajo termine en 0 o 00.',
    schoolComparison: {
      schoolTitle: 'Resta tradicional con llevadas',
      schoolSteps: [
        '2 − 7 no puedo → 12 − 7 = 5 (llevo 1).',
        '4 − (9 + 1) = 4 − 10 no puedo → 14 − 10 = 4 (llevo 1).',
        '8 − (3 + 1) = 4.',
      ],
      schoolCognitiveLoad: 'Dos préstamos encadenados en columnas adyacentes.',
      numeraAdvantage: 'Suma +3 a ambos: 845 − 400 = 445. ¡Listo en medio segundo!',
      mentalStepsSaved: 'Elimina las dos llevadas de golpe.',
    },
    solve: solveConstantDiff,
    generateProblem: generateConstantDiff,
  },
];
