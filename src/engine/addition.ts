import type {
  ChainPairGroup,
  ChainPairsData,
  CompensationMagnetData,
  Difficulty,
  MathMethodDefinition,
  MethodInputs,
  MethodTrace,
  PlaceValueGroup,
  PlaceValueMergeData,
  TraceStep,
} from '../types/math';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatEs(n: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4 }).format(n);
}

function placeLabel(place: number): string {
  switch (place) {
    case 10000:
      return 'Decenas de millar';
    case 1000:
      return 'Millares';
    case 100:
      return 'Centenas';
    case 10:
      return 'Decenas';
    case 1:
      return 'Unidades';
    default:
      return `Orden ${place}`;
  }
}

function solveLeftToRight(inputs: MethodInputs): MethodTrace {
  const a = Math.round(inputs.a);
  const b = Math.round(inputs.b);
  const total = a + b;

  const absMax = Math.max(Math.abs(a), Math.abs(b));
  const highestPlace =
    absMax === 0 ? 1 : Math.pow(10, Math.floor(Math.log10(absMax)));

  const groups: PlaceValueGroup[] = [];
  let runningTotal = 0;

  for (let place = highestPlace; place >= 1; place = Math.floor(place / 10)) {
    const partA = Math.trunc(a / place) % 10 * place;
    const partB = Math.trunc(b / place) % 10 * place;
    if (partA === 0 && partB === 0 && absMax > 0) {
      continue;
    }
    const sum = partA + partB;
    runningTotal += sum;
    groups.push({
      label: placeLabel(place),
      place,
      partA,
      partB,
      sum,
      runningTotal,
    });
  }

  if (groups.length === 0) {
    groups.push({
      label: 'Unidades',
      place: 1,
      partA: 0,
      partB: 0,
      sum: 0,
      runningTotal: 0,
    });
  }

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Descompón de izquierda a derecha',
      narration: `En lugar de empezar por las unidades como en la escuela, separamos ${a} y ${b} por su valor más grande primero para tener una estimación inmediata del resultado.`,
      expression: `${a} + ${b} → ${groups.map((g) => `(${g.partA} + ${g.partB})`).join(' + ')}`,
      runningValue: 0,
      highlightKey: 'intro',
      visualData: { stage: 'split', groupCount: groups.length },
    },
  ];

  groups.forEach((group, idx) => {
    const prev = group.runningTotal - group.sum;
    const expr =
      idx === 0
        ? `${group.partA} + ${group.partB} = ${group.sum}`
        : `${prev} + (${group.partA} + ${group.partB}) = ${prev} + ${group.sum} = ${group.runningTotal}`;
    steps.push({
      index: idx + 1,
      title: `Suma ${group.label.toLowerCase()}`,
      narration:
        idx === 0
          ? `Arrancamos con las ${group.label.toLowerCase()}: ${group.partA} más ${group.partB} son ${group.sum}. ¡Ya conocemos la magnitud exacta!`
          : `Añadimos las ${group.label.toLowerCase()}: ${group.partA} más ${group.partB} suman ${group.sum}. Lo agregamos a ${prev} y llegamos a ${group.runningTotal}.`,
      expression: expr,
      runningValue: group.runningTotal,
      highlightKey: `group-${idx}`,
      visualData: { groupIndex: idx, place: group.place, runningTotal: group.runningTotal },
    });
  });

  steps.push({
    index: groups.length + 1,
    title: 'Resultado consolidado',
    narration: `Al fusionar cada bloque de mayor a menor valor, obtenemos exactamente ${total} sin necesidad de recordar llevadas sueltas.`,
    expression: `${a} + ${b} = ${total}`,
    runningValue: total,
    highlightKey: 'done',
    visualData: { total },
  });

  const visual: PlaceValueMergeData = {
    kind: 'place-value-merge',
    a,
    b,
    total,
    groups,
  };

  return {
    methodId: 'add-left-to-right',
    visualizer: 'place-value-merge',
    inputs: { a, b },
    problemText: `${a} + ${b}`,
    answer: total,
    formattedAnswer: formatEs(total),
    steps,
    visual,
    visualSummary: {
      groups: groups.length,
      highestPlace,
      total,
    },
  };
}

interface MagnetCandidate {
  side: 'a' | 'b';
  delta: number;
  target: number;
  stepBase: number;
  score: number;
}

function findBestMilestone(n: number): { target: number; delta: number; stepBase: number; score: number } {
  const bases = [10, 100, 1000];
  let best: { target: number; delta: number; stepBase: number; score: number } | null = null;

  for (const base of bases) {
    if (n < base && base > 100) continue;
    if (n < base / 2 && base > 10) continue;
    const rem = ((n % base) + base) % base;
    if (rem === 0) continue;
    const delta = base - rem;
    const target = n + delta;
    // Lower score = better candidate (smaller delta, strongly prefer 100/1000)
    const bonus = base === 1000 ? 0.25 : base === 100 ? 0.45 : 1;
    const score = delta * bonus;
    if (!best || score < best.score) {
      best = { target, delta, stepBase: base, score };
    }
  }

  if (!best) {
    // Already a round multiple of 10/100/1000
    return { target: n, delta: 0, stepBase: 10, score: Infinity };
  }
  return best;
}

function solveCompensation(inputs: MethodInputs): MethodTrace {
  const a = Math.round(inputs.a);
  const b = Math.round(inputs.b);
  const total = a + b;

  const candA = findBestMilestone(a);
  const candB = findBestMilestone(b);

  let chosen: MagnetCandidate;

  if (candA.delta > 0 || candB.delta > 0) {
    if (candA.score <= candB.score) {
      chosen = { side: 'a', ...candA };
    } else {
      chosen = { side: 'b', ...candB };
    }
  } else if (a > 0 || b > 0) {
    // Both already multiples of 10/100/1000 — regroup cleanly with delta > 0
    if (b > 0) {
      const unit = b % 100 === 0 && a % 100 === 0 ? 100 : 10;
      const delta = Math.min(unit, b);
      chosen = { side: 'a', delta, target: a + delta, stepBase: unit, score: delta };
    } else {
      const unit = a % 100 === 0 ? 100 : 10;
      const delta = Math.min(unit, a);
      chosen = { side: 'b', delta, target: b + delta, stepBase: unit, score: delta };
    }
  } else {
    chosen = { side: 'a', delta: 0, target: 0, stepBase: 10, score: 0 };
  }

  const otherVal = chosen.side === 'a' ? b : a;
  const roundedVal = chosen.side === 'a' ? a : b;
  const mode: 'transfer' | 'overshoot' =
    chosen.delta > 0 && otherVal >= chosen.delta ? 'transfer' : 'overshoot';

  const targetA =
    mode === 'transfer'
      ? chosen.side === 'a'
        ? a + chosen.delta
        : a - chosen.delta
      : chosen.side === 'a'
      ? a + chosen.delta
      : a;

  const targetB =
    mode === 'transfer'
      ? chosen.side === 'b'
        ? b + chosen.delta
        : b - chosen.delta
      : chosen.side === 'b'
      ? b + chosen.delta
      : b;

  const milestoneLabel =
    candA.delta === 0 && candB.delta === 0
      ? `Reagrupación limpia (+${chosen.delta})`
      : `${roundedVal} → ${chosen.target} (imán a múltiplo de ${chosen.stepBase})`;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Detecta el número casi redondo',
      narration:
        candA.delta === 0 && candB.delta === 0
          ? `Ambos sumandos ya son números redondos. Podemos reagrupar ${chosen.delta} para ver el equilibrio de la suma.`
          : `Observa que ${roundedVal} está a solo ${chosen.delta} de distancia de ${chosen.target}. ¡Un imán decimal perfecto!`,
      expression: `${a} + ${b}`,
      runningValue: `${roundedVal} ≈ ${chosen.target}`,
      highlightKey: 'detect',
      visualData: { roundedSide: chosen.side, delta: chosen.delta },
    },
  ];

  if (mode === 'transfer') {
    const newOther = chosen.side === 'a' ? targetB : targetA;
    steps.push(
      {
        index: 1,
        title: `Transfiere ${chosen.delta} de un lado al otro`,
        narration: `Le pedimos ${chosen.delta} a ${otherVal} (queda en ${newOther}) y se los damos a ${roundedVal} para formar ${chosen.target}. El total no cambia.`,
        expression: `${a} + ${b} = ${targetA} + ${targetB}`,
        runningValue: `${targetA} + ${targetB}`,
        highlightKey: 'transfer',
        visualData: { targetA, targetB, mode: 'transfer', delta: chosen.delta },
      },
      {
        index: 2,
        title: 'Suma directa sin esfuerzo',
        narration: `Ahora sumar ${targetA} + ${targetB} es inmediato en la mente: ${total}.`,
        expression: `${targetA} + ${targetB} = ${total}`,
        runningValue: total,
        highlightKey: 'done',
        visualData: { total },
      }
    );
  } else {
    const tempTotal = targetA + targetB;
    steps.push(
      {
        index: 1,
        title: `Redondea hacia arriba (+${chosen.delta})`,
        narration: `Como ${otherVal} es menor que ${chosen.delta}, sumamos temporalmente ${chosen.delta} a ${roundedVal} para trabajar con ${chosen.target}.`,
        expression: `${targetA} + ${targetB} = ${tempTotal}`,
        runningValue: tempTotal,
        highlightKey: 'overshoot',
        visualData: { targetA, targetB, tempTotal, mode: 'overshoot' },
      },
      {
        index: 2,
        title: `Compensa el exceso (−${chosen.delta})`,
        narration: `Para ser exactos, devolvemos los ${chosen.delta} que añadimos de más: ${tempTotal} − ${chosen.delta} = ${total}.`,
        expression: `${tempTotal} − ${chosen.delta} = ${total}`,
        runningValue: total,
        highlightKey: 'done',
        visualData: { total, delta: chosen.delta },
      }
    );
  }

  const visual: CompensationMagnetData = {
    kind: 'compensation-magnet',
    originalA: a,
    originalB: b,
    targetA,
    targetB,
    roundedSide: chosen.side,
    delta: chosen.delta,
    mode,
    total,
    milestoneLabel,
  };

  return {
    methodId: 'add-compensation',
    visualizer: 'compensation-magnet',
    inputs: { a, b },
    problemText: `${a} + ${b}`,
    answer: total,
    formattedAnswer: formatEs(total),
    steps,
    visual,
    visualSummary: {
      mode,
      delta: chosen.delta,
      milestone: chosen.target,
      total,
    },
  };
}

function scorePairFriendliness(sum: number): number {
  const abs = Math.abs(sum);
  if (abs === 0) return 0;
  if (abs % 100 === 0) return 0;
  if (abs % 50 === 0) return 4;
  if (abs % 10 === 0) return 8;
  const dist10 = Math.min(abs % 10, 10 - (abs % 10));
  const dist100 = Math.min(abs % 100, 100 - (abs % 100));
  return 100 + dist10 * 12 + dist100 * 0.1;
}

function solveChainGrouping(inputs: MethodInputs): MethodTrace {
  const a = Math.round(inputs.a);
  const b = Math.round(inputs.b);
  const c = Math.round(inputs.c ?? 0);
  const d = Math.round(inputs.d ?? 0);
  const values = [a, b, c, d];
  const total = a + b + c + d;

  const partitions: Array<[[number, number], [number, number]]> = [
    [[0, 1], [2, 3]],
    [[0, 2], [1, 3]],
    [[0, 3], [1, 2]],
  ];

  let bestPart = partitions[0];
  let bestScore = Infinity;

  for (const part of partitions) {
    const s1 = values[part[0][0]] + values[part[0][1]];
    const s2 = values[part[1][0]] + values[part[1][1]];
    const score = scorePairFriendliness(s1) + scorePairFriendliness(s2);
    if (score < bestScore) {
      bestScore = score;
      bestPart = part;
    }
  }

  const pairs: ChainPairGroup[] = bestPart.map(([li, ri], idx) => {
    const leftVal = values[li];
    const rightVal = values[ri];
    const pairSum = leftVal + rightVal;
    return {
      leftIndex: li,
      rightIndex: ri,
      leftVal,
      rightVal,
      pairSum,
      isFriendly: pairSum % 10 === 0,
      stepIndex: idx + 1,
    };
  });

  const [p1, p2] = pairs;
  const friendlyCount = pairs.filter((p) => p.isFriendly).length;

  const steps: TraceStep[] = [
    {
      index: 0,
      title: 'Busca parejas magnéticas de 10 o 100',
      narration: `Antes de sumar en fila (${values.join(' + ')}), observa las terminaciones. La propiedad conmutativa y asociativa nos permite emparejar primero los números que forman decenas o centenas exactas.`,
      expression: `${values.join(' + ')}`,
      runningValue: `${friendlyCount} pareja(s) redonda(s)`,
      highlightKey: 'intro',
      visualData: { values, friendlyCount },
    },
    {
      index: 1,
      title: `Empareja ${p1.leftVal} + ${p1.rightVal}`,
      narration: p1.isFriendly
        ? `¡Perfecto! ${p1.leftVal} y ${p1.rightVal} encajan exactamente para sumar ${p1.pairSum}, un múltiplo redondo muy cómodo.`
        : `Agrupamos ${p1.leftVal} + ${p1.rightVal} = ${p1.pairSum} como la mejor pareja posible de este grupo.`,
      expression: `${p1.leftVal} + ${p1.rightVal} = ${p1.pairSum}`,
      runningValue: p1.pairSum,
      highlightKey: 'pair-0',
      visualData: { pairIndex: 0, pairSum: p1.pairSum, isFriendly: p1.isFriendly },
    },
    {
      index: 2,
      title: `Empareja ${p2.leftVal} + ${p2.rightVal}`,
      narration: p2.isFriendly
        ? `Los dos restantes también forman un número redondo: ${p2.leftVal} + ${p2.rightVal} = ${p2.pairSum}.`
        : `Sumamos la segunda pareja: ${p2.leftVal} + ${p2.rightVal} = ${p2.pairSum}.`,
      expression: `${p2.leftVal} + ${p2.rightVal} = ${p2.pairSum}`,
      runningValue: `${p1.pairSum} + ${p2.pairSum}`,
      highlightKey: 'pair-1',
      visualData: { pairIndex: 1, pairSum: p2.pairSum, isFriendly: p2.isFriendly },
    },
    {
      index: 3,
      title: 'Une ambas parejas en un solo golpe',
      narration: `Ahora solo queda sumar dos números limpios: ${p1.pairSum} + ${p2.pairSum} = ${total}. ¡Mucho más rápido que sumar uno por uno!`,
      expression: `${p1.pairSum} + ${p2.pairSum} = ${total}`,
      runningValue: total,
      highlightKey: 'done',
      visualData: { total },
    },
  ];

  const visual: ChainPairsData = {
    kind: 'chain-pairs',
    values,
    pairs,
    total,
  };

  return {
    methodId: 'add-chain-grouping',
    visualizer: 'chain-pairs',
    inputs: { a, b, c, d },
    problemText: `${a} + ${b} + ${c} + ${d}`,
    answer: total,
    formattedAnswer: formatEs(total),
    exactNote:
      friendlyCount === 2
        ? '¡Doble pareja redonda! Ambas sumas son múltiplos exactos de 10 o 100.'
        : friendlyCount === 1
        ? 'Se detectó una pareja redonda (múltiplo de 10 o 100).'
        : 'Partición óptima seleccionada para minimizar la distancia a múltiplos de 10.',
    steps,
    visual,
    visualSummary: {
      pairSums: [p1.pairSum, p2.pairSum],
      friendlyCount,
      total,
    },
  };
}

function generateLeftToRight(difficulty: Difficulty) {
  const ranges: Record<Difficulty, [number, number]> = {
    1: [12, 89],
    2: [120, 499],
    3: [230, 999],
    4: [1050, 4899],
    5: [2150, 9599],
  };
  const [min, max] = ranges[difficulty];
  const a = randInt(min, max);
  const b = randInt(min, max);
  return { inputs: { a, b }, prompt: `${a} + ${b}`, answer: a + b };
}

function generateCompensation(difficulty: Difficulty) {
  let a: number;
  let b: number;
  if (difficulty <= 2) {
    const base = randInt(2, 9) * 10;
    const offset = randInt(1, 3);
    a = base - offset;
    b = randInt(15, 78);
  } else if (difficulty === 3) {
    const base = randInt(2, 9) * 100;
    const offset = randInt(1, 9);
    a = base - offset;
    b = randInt(45, 485);
  } else if (difficulty === 4) {
    const base = randInt(3, 9) * 100;
    const offset = randInt(1, 15);
    a = base - offset;
    b = randInt(125, 899);
  } else {
    const base = randInt(1, 8) * 1000;
    const offset = randInt(2, 35);
    a = base - offset;
    b = randInt(250, 3999);
  }
  if (Math.random() > 0.5) [a, b] = [b, a];
  return { inputs: { a, b }, prompt: `${a} + ${b}`, answer: a + b };
}

function generateChainGrouping(difficulty: Difficulty) {
  let target1: number;
  let target2: number;
  if (difficulty === 1) {
    target1 = 10;
    target2 = 10;
  } else if (difficulty === 2) {
    target1 = randInt(2, 5) * 10;
    target2 = randInt(2, 5) * 10;
  } else if (difficulty === 3) {
    target1 = 100;
    target2 = randInt(4, 10) * 10;
  } else if (difficulty === 4) {
    target1 = 100;
    target2 = 100;
  } else {
    target1 = randInt(2, 5) * 100;
    target2 = randInt(1, 4) * 100;
  }

  const x1 = randInt(Math.max(1, Math.floor(target1 * 0.15)), Math.max(2, target1 - Math.max(1, Math.floor(target1 * 0.15))));
  const x2 = target1 - x1;
  const y1 = randInt(Math.max(1, Math.floor(target2 * 0.15)), Math.max(2, target2 - Math.max(1, Math.floor(target2 * 0.15))));
  const y2 = target2 - y1;

  // Shuffle order so the solver discovers the optimal pairing
  const arr = [x1, x2, y1, y2];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const [a, b, c, d] = arr;
  return {
    inputs: { a, b, c, d },
    prompt: `${a} + ${b} + ${c} + ${d}`,
    answer: a + b + c + d,
  };
}

export const ADDITION_METHODS: MathMethodDefinition[] = [
  {
    id: 'add-left-to-right',
    pillar: 'addition',
    name: 'Suma de Izquierda a Derecha',
    shortName: 'Izq. → Der.',
    tagline: 'Atrapa primero los números grandes y olvida las llevadas.',
    difficulty: 1,
    everydayScore: 5,
    visualizer: 'place-value-merge',
    inputSpecs: [
      { key: 'a', label: 'Primer sumando', min: 1, max: 9999, defaultValue: 476 },
      { key: 'b', label: 'Segundo sumando', min: 1, max: 9999, defaultValue: 358 },
    ],
    presets: [
      { label: '47 + 36', inputs: { a: 47, b: 36 } },
      { label: '476 + 358', inputs: { a: 476, b: 358 } },
      { label: '1240 + 685', inputs: { a: 1240, b: 685 } },
      { label: '3524 + 2791', inputs: { a: 3524, b: 2791 } },
    ],
    whenToUse: [
      'Sumas de 2, 3 o 4 cifras donde ningún sumando está muy cerca de una centena exacta.',
      'Cuando quieres estimar el total aproximado desde el primer segundo.',
      'Al sumar precios o totales mentalmente mientras lees de izquierda a derecha.',
    ],
    mentalTrigger: 'Lee primero las centenas o millares: "400 más 300 son 700..."',
    schoolComparison: {
      schoolTitle: 'Suma tradicional en columna (derecha a izquierda)',
      schoolSteps: [
        '6 + 8 = 14 (escribes 4, llevas 1).',
        '7 + 5 + 1 = 13 (escribes 3, llevas 1).',
        '4 + 3 + 1 = 8 (escribes 8).',
        'Lees el resultado al revés: 834.',
      ],
      schoolCognitiveLoad: 'Alta en memoria verbal: exige guardar dígitos al revés y recordar cada "llevada".',
      numeraAdvantage: 'Mantiene un único total acumulado en todo momento y coincide con cómo leemos los números.',
      mentalStepsSaved: 'Elimina el 100% de las llevadas ocultas.',
    },
    solve: solveLeftToRight,
    generateProblem: generateLeftToRight,
  },
  {
    id: 'add-compensation',
    pillar: 'addition',
    name: 'Compensación Magnética',
    shortName: 'Compensación',
    tagline: 'Redondea al imán decimal más cercano y equilibra la balanza.',
    difficulty: 1,
    everydayScore: 5,
    visualizer: 'compensation-magnet',
    inputSpecs: [
      { key: 'a', label: 'Primer sumando', min: 1, max: 9999, defaultValue: 398 },
      { key: 'b', label: 'Segundo sumando', min: 1, max: 9999, defaultValue: 247 },
    ],
    presets: [
      { label: '39 + 26', inputs: { a: 39, b: 26 } },
      { label: '398 + 247', inputs: { a: 398, b: 247 } },
      { label: '149 + 86', inputs: { a: 149, b: 86 } },
      { label: '995 + 438', inputs: { a: 995, b: 438 } },
    ],
    whenToUse: [
      'Uno de los sumandos termina en 7, 8 o 9 (o en 95–99).',
      'Al sumar precios acabados en 99 o 95 céntimos.',
      'Cuando transferir 1, 2 o 3 unidades convierte el problema en trivial.',
    ],
    mentalTrigger: 'Si ves un 8 o 9 al final, piensa: "¿cuánto le falta para llegar al 0 más cercano?"',
    schoolComparison: {
      schoolTitle: 'Suma tradicional columna a columna',
      schoolSteps: [
        '8 + 7 = 15 (escribes 5, llevas 1).',
        '9 + 4 + 1 = 14 (escribes 4, llevas 1).',
        '3 + 2 + 1 = 6.',
      ],
      schoolCognitiveLoad: 'Dos llevadas consecutivas y riesgo de error al sumar 9 + 4 + 1.',
      numeraAdvantage: 'Mueves 2 de un lado al otro y transformas 398 + 247 en 400 + 245.',
      mentalStepsSaved: 'De 3 pasos con llevadas a 1 sola mirada.',
    },
    solve: solveCompensation,
    generateProblem: generateCompensation,
  },
  {
    id: 'add-chain-grouping',
    pillar: 'addition',
    name: 'Agrupación en Pares de 10 y 100',
    shortName: 'Parejas 10/100',
    tagline: 'Empareja los números que encajan como piezas de puzle hacia múltiplos redondos.',
    difficulty: 1,
    everydayScore: 5,
    visualizer: 'chain-pairs',
    inputSpecs: [
      { key: 'a', label: 'Sumando 1', min: 1, max: 999, defaultValue: 37 },
      { key: 'b', label: 'Sumando 2', min: 1, max: 999, defaultValue: 24 },
      { key: 'c', label: 'Sumando 3', min: 1, max: 999, defaultValue: 63 },
      { key: 'd', label: 'Sumando 4', min: 1, max: 999, defaultValue: 76 },
    ],
    presets: [
      { label: '37 + 24 + 63 + 76', inputs: { a: 37, b: 24, c: 63, d: 76 } },
      { label: '8 + 15 + 2 + 25', inputs: { a: 8, b: 15, c: 2, d: 25 } },
      { label: '145 + 38 + 55 + 62', inputs: { a: 145, b: 38, c: 55, d: 62 } },
      { label: '19 + 43 + 81 + 57', inputs: { a: 19, b: 43, c: 81, d: 57 } },
    ],
    whenToUse: [
      'Listas cortas de 4 o más sumandos (tickets de compra, puntuaciones, gastos del día).',
      'Siempre que detectes complementos de unidad (3+7, 4+6, 2+8, 1+9, 5+5).',
      'Cuando prefieres dos sumas de 100 en lugar de una cadena larga de llevadas.',
    ],
    mentalTrigger: 'Escanea las últimas cifras primero: ¡une las que sumen 10!',
    schoolComparison: {
      schoolTitle: 'Sumar secuencialmente de izquierda a derecha',
      schoolSteps: [
        '37 + 24 = 61.',
        '61 + 63 = 124.',
        '124 + 76 = 200.',
      ],
      schoolCognitiveLoad: 'Te obliga a arrastrar totales incómodos (61, 124) con varias llevadas.',
      numeraAdvantage: 'Emparejas (37 + 63 = 100) y (24 + 76 = 100) → 200 al instante.',
      mentalStepsSaved: 'Cero totales intermedios feos.',
    },
    solve: solveChainGrouping,
    generateProblem: generateChainGrouping,
  },
];
